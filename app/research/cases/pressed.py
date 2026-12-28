"""0009 post-study diagnostic. Frozen Java sources are read only, trial APKs are local."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
import time

from PIL import Image, ImageChops

from lab import ROOT, check
from research.android import package
from research.android.run import run
from research.android.guest import session, monitor, scoped, capture, touch


# A1 and B1 reach the same choices by three different tap orders.
TRIALS = {
    "a": ("after", "postcardcinderpath", "final class Key extends Button {",
          ((90, 499), (256, 429), (266, 355), (169, 553), (83, 559), (241, 556))),
    "b": ("before", "postcardjettysun", "class Choice extends RadioButton {",
          ((98, 503), (255, 424), (256, 349), (178, 559), (85, 558), (254, 553))),
}
SEQUENCES = ((0, 1, 2), (1, 2, 0), (2, 0, 1))
BODY = (0, 28, 360, 592)


def source(tag, change):
    side, _, anchor, _ = TRIALS[tag]
    path = ROOT / "runs" / "0009" / side / "out/01/MainActivity.java"
    text = path.read_text()
    check(text.count(anchor) == 1, "Check class definition")
    indent = " " * (8 if tag == "a" else 12)
    code = ("@Override protected void drawableStateChanged() {",
            "    super.drawableStateChanged();", "    invalidate();", "}")
    if change:
        return text.replace(anchor, anchor + "".join("\n" + indent + line for line in code))
    return text


def build(output):
    dest = scoped(output)
    dest.mkdir()
    for tag, (_, appid, _, _) in TRIALS.items():
        for change in (False, True):
            variant = "refresh" if change else "original"
            name = appid + ("refresh" if change else "")
            with TemporaryDirectory(dir=dest) as directory:
                trial = Path(directory)
                (trial / "res").mkdir()
                (trial / "MainActivity.java").write_text(source(tag, change))
                (trial / "AndroidManifest.xml").write_text(f"""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="io.github.highkcal.designlab.{name}"
    android:versionCode="1" android:versionName="1.0">
    <uses-sdk android:minSdkVersion="35" android:targetSdkVersion="35" />
    <application
        android:label="두 번 찍는 밤"
        android:theme="@android:style/Theme.Material.Light.NoActionBar"
        android:allowBackup="false" android:enableOnBackInvokedCallback="true">
        <activity android:name="studio.app.MainActivity" android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
""")
                package.build(trial, dest / f"{tag}-{variant}.apk")


def display(folder, name):
    with Image.open(scoped(folder / (name + ".png"))) as image:
        check(image.mode == "RGB" and image.size == (360, 640), "Expected a 360×640 RGB capture")
        return image.crop(BODY)


def route(tap, snap, delay):
    snap("start")
    for i, order in enumerate(SEQUENCES):
        mark = str(i) + "-"
        for j in order:
            tap(j, .74)
        snap(mark + "arrive")
        delay(1.6)
        snap(mark + "late")
        tap(order[0], .85)
        snap(mark + "repeat")
        tap(3, .77)
        snap(mark + "proof")
        tap(4, .77)
        snap(mark + "back")
        tap(3, .77)
        tap(5, .77)
        snap(mark + "reset")


def host(folder, tag, label, apk):
    """Use content coordinates and the API 35 runner's own 32 ms tap."""
    actions = []
    points = ((90, 523), (260, 440), (260, 351), (176, 591), (80, 589), (246, 590))

    def delay(seconds):
        actions.append({"wait": round(1000 * seconds)})

    def tap(i, pause):
        actions.append({"tap": list(points[i])})
        delay(pause - .2)  # the runner already idles 200 ms after a tap

    route(tap, lambda name: actions.append({"shot": name}), delay)
    dest = scoped(folder)
    check(not dest.exists(), "Choose a new output")
    with TemporaryDirectory(dir=ROOT / ".local") as work:
        trial = Path(work) / "MainActivity.java"
        trial.write_text(source(tag, label == "refresh"))
        run(trial, dest, 360, 640, actions=actions, resources=apk, public_api=True)

    def read(name):
        with Image.open(scoped(dest / (name + ".png"))) as frame:
            return frame.convert("RGB")

    return report(read)


def record(folder, tag, label):
    """Start with the indicated APK open at the original selection."""
    points = TRIALS[tag][3]
    prefix = tag + "-" + label
    check(not any(p for p in folder.glob(prefix + "-*.png") if not p.stem.startswith(prefix + "-drag-")),
          "Use a fresh series")
    with monitor(folder) as (send, size):
        check(size == (360, 640), "Use the tested guest layout")

        def snap(step):
            capture(send, folder, prefix + "-" + step)

        def tap(i, delay):
            touch(send, size, points[i])
            time.sleep(delay)

        route(tap, snap, time.sleep)


def report(read):
    """Separate transient paint, selected artwork, choice controls, reset and navigation."""
    start, proof, back = read("start"), read("0-proof"), read("0-back")
    check(start.tobytes() != back.tobytes() and proof.tobytes() not in
          (start.tobytes(), back.tobytes()), "Expected different selection and handoff states")
    rows = []
    for i in range(len(SEQUENCES)):
        def shot(step):
            return read(str(i) + "-" + step)

        for ref, name in ((start, "reset"), (proof, "proof"), (back, "back")):
            check(ref.tobytes() == shot(name).tobytes(), f"Check {name} in order {i}")
        images = [shot(k) for k in ("arrive", "late", "repeat")]
        rows.append(tuple(ImageChops.difference(im, back).getbbox() for im in images))
    return rows


def drag(folder, tag, label):
    """Check the press itself, then cancel by dragging off a different choice."""
    stem = f"{tag}-{label}-drag-"
    with monitor(folder) as (send, size):
        check(size == (360, 640), "Check scene size")
        check(not any(folder.glob(stem + "*.png")), "Use a fresh series")
        capture(send, folder, stem + "initial")

        def pressed():
            time.sleep(.16)
            capture(send, folder, stem + "down")

        x, y = TRIALS[tag][3][2]
        touch(send, size, [x, y, 150, 120], while_down=pressed)
        time.sleep(1.1)
        capture(send, folder, stem + "cancel")
    initial = display(folder, stem + "initial")
    for action in ("down", "cancel"):
        delta = ImageChops.difference(initial, display(folder, stem + action))
        print(action, delta.getbbox(), flush=True)


def compare(original, refresh):
    """Match starts, handoffs and resets before interpreting any change in pressed paint."""
    results = []
    for read in (original, refresh):
        rows = report(read)
        start = read("start")
        for name in ("drag-initial", "drag-cancel"):
            check(start.tobytes() == read(name).tobytes(), f"Unexpected change at {name}")
        pressed = ImageChops.difference(start, read("drag-down")).getbbox()
        results.append((pressed, rows))
    for key in ("start", "0-proof", "0-back"):
        check(original(key).tobytes() == refresh(key).tobytes(), f"Control changed at {key}")
    return results


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    modes = cli.add_subparsers(dest="action", required=True)
    modes.add_parser("build").add_argument("dest", type=Path)
    replay = modes.add_parser("host")
    replay.add_argument("apks", type=Path)
    replay.add_argument("dest", type=Path)
    for op in ("record", "read", "drag", "compare"):
        sub = modes.add_parser(op)
        sub.add_argument("guest")
        sub.add_argument("choice", choices=TRIALS)
        if op != "compare":
            sub.add_argument("variant", choices=("original", "refresh"))
    args = cli.parse_args()
    if args.action == "build":
        build(args.dest)
        return
    if args.action == "host":
        dest = scoped(args.dest)
        dest.mkdir()
        for tag in TRIALS:
            for variant in ("original", "refresh"):
                stem = f"{tag}-{variant}"
                apk = scoped(args.apks / (stem + ".apk"))
                print(stem, host(dest / stem, tag, variant, apk), flush=True)
        return
    folder = session(args.guest)
    if args.action == "compare":
        def reader(variant):
            return lambda key: display(folder, f"{args.choice}-{variant}-{key}")

        pair = compare(reader("original"), reader("refresh"))
        for name, (pressed, rows) in zip(("original", "refresh"), pair):
            print(name, "down", pressed)
            for order, row in zip(SEQUENCES, rows):
                print(order, *row)
        return
    if args.action == "drag":
        return drag(folder, args.choice, args.variant)
    if args.action == "record":
        record(folder, args.choice, args.variant)
    stem = f"{args.choice}-{args.variant}-"
    for order, row in zip(SEQUENCES, report(lambda name: display(folder, stem + name))):
        print(order, *row)


if __name__ == "__main__":
    main()
