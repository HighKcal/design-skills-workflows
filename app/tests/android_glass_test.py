"""Build the palette reader and exercise its document flow offline on the API 35 host."""
import os
from struct import pack
import unittest
from zlib import crc32

from PIL import Image, ImageDraw

from research.android import package, public_api, run


SOURCE = run.local("tests/fixtures/glass")


def palette(folder, name):
    # Fixed coordinates from the companion palette, independent of the reader's math.
    if name.startswith("large"):
        size, x, ys, bottom = (720, 1280), 120, (376, 496, 616, 736), 56
        left, right, half, clock = 36, 201, 43, 36
        points = [("뒤로", 48, 1252), ("홈  ", 128, 1252), ("목록", 334, 1245), ("아래", 219, 1252)]
    else:
        size, x, ys, bottom = (360, 640), 60, (202, 262, 322, 382), 48
        left, right, half, clock = 18, 100, 21, 12
        points = [("뒤로", 74, 616), ("홈  ", 179, 616), ("최근", 281, 616), ("아래", 134, 619)]
    image = Image.new("RGB", size, "#191919")
    draw = ImageDraw.Draw(image)
    lines = [f"{size[0]}×{size[1]}  ·  위/아래 28/{bottom} 가정", "", f"색판 x={x}  ·  sRGB",
             " y    기준      중심     일치   오차"]
    for i, (y, ref) in enumerate(zip(ys, ("FF0000", "00FF00", "0000FF", "28344A"))):
        value, count, center, worst = ref, 25, 0, 0
        if name.endswith("-swap"):
            value = ("0000FF", "00FF00", "FF0000", "4A3428")[i]
            center = worst = (255, 0, 255, 34)[i]
        draw.rectangle((left, y-half, right, y+half-1), fill="#" + value)
        if name == "noise" and i == 0:
            image.putpixel((x, y), (253, 0, 1))
            value, count, center, worst = "FD0001", 1, 2, 2
        if name == "noise" and i == 3:
            image.putpixel((x+2, y-2), (0, 1, 2))
            image.putpixel((x-3, y), (255, 255, 255))  # Outside the 5×5 sample.
            count, worst = 24, 72
        lines.append(f"{y:3d}  {ref}  {value}  {count:2d}/25 {center:3d}/{worst}")
    lines += ["", "후보     x,   y    중심    일치"]
    if name == "no-clock":
        lines.append("시계  구별 안 됨")
    else:
        draw.point([(clock, 9), (clock+5, 9)], fill="#FEFEFE")
        lines.append(f"시계  {clock:3d},   9  FEFEFE   1/25")
    lines.append("위쪽    2,   4  191919  25/25")
    for label, px, py in points:
        color = "F6F7F8" if label == "아래" else "CBA811"
        draw.rectangle((px-2, py-2, px+2, py+2), fill="#" + color)
        lines.append(f"{label}  {px:3d},{py:4d}  {color}  25/25")
    lines += ["", "일치  중심과 같은 수 (5×5)", "오차  최대 채널 차이 (중심/5×5)", "위쪽·아래는 배경 표본입니다."]
    (folder / f"{name}.txt").write_text("\n".join(lines), encoding="utf-8")
    image.save(folder / f"{name}.png")


def controls(folder):
    with Image.open(folder / "small.png") as small:
        small.save(folder / "wrong-format.jpg")
        small.save(folder / "animation.png", save_all=True, append_images=[Image.new("RGB", small.size)])
        small.crop((0, 0, 360, 641)).save(folder / "wrong-size.png")
        Image.new("RGB", small.size, "#191919").save(folder / "blank.png")
        alpha = small.convert("RGBA")
        alpha.putpixel((60, 202), (255, 0, 0, 0))
        alpha.save(folder / "transparent.png")
        small.putpixel((21, 202), (25, 25, 25))
        small.save(folder / "bad-edge.png")
    data = (folder / "small.png").read_bytes()
    (folder / "truncated.png").write_bytes(data[:-1])
    # Keep a valid IEND and CRC on both sides of the 8 MiB limit.
    for name, extra in (("limit", 0), ("oversize", 1)):
        length = 8 * 1024 * 1024 + extra - len(data) - 12
        chunk = b"paDd" + bytes(length)
        payload = pack(">I", length) + chunk + pack(">I", crc32(chunk))
        (folder / f"{name}.png").write_bytes(data[:-12] + payload + data[-12:])


class AndroidGlass(unittest.TestCase):
    def test_palette_reader(self):
        with public_api.android_classpath() as (work, flags):
            apk = work / "glass.apk"
            dex = package.build(SOURCE, apk)
            self.assertNotIn(b"Lstudio/app/GlassTest;", package.dex_definitions(dex))
            inputs = work / "input"
            inputs.mkdir()
            for name in ("small", "large", "small-swap", "large-swap", "noise", "no-clock"):
                palette(inputs, name)
            controls(inputs)

            # Only the test harness needs Robolectric. Compile the Activity against public API 35.
            config = work / "com/android/tools/test_config.properties"
            config.parent.mkdir(parents=True)
            config.write_text(f"android_merged_manifest={(SOURCE / 'AndroidManifest.xml').as_uri()}\n"
                              "android_custom_package=studio.palette.glass\n"
                              f"android_resource_apk={apk.as_uri()}\n")
            deps = run.local(run.INSTALL / "deps")
            jars = [run.local((deps / name).with_suffix(".jar")) for name in run.artifacts()]
            with public_api.compiled_classes(work, flags, SOURCE / "MainActivity.java") as (app, _, _):
                cp = os.pathsep.join(map(str, [work, app, *jars]))
                result = public_api.javac(work, "--release", "17", "-cp", cp, "-d", work,
                                          run.local(SOURCE / "GlassTest.java"))
                self.assertEqual(result.returncode, 0, result.stdout)
                report = package.command(
                    work, package.BIN / "java", *package.jvm(work), "-Djava.awt.headless=true",
                    f"-Dglass.dir={inputs}", f"-Drobolectric.dependency.dir={deps}",
                    "-Drobolectric.usePreinstrumentedJars=false", "-Drobolectric.offline=true",
                    *[f"--add-opens={name}=ALL-UNNAMED" for name in run.OPENS],
                    "-cp", cp, "org.junit.runner.JUnitCore", "studio.app.GlassTest")
                self.assertIn("OK (3 tests)", report)
