"""Build or run a trusted single-file Flutter app in a Linux debug window."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from lab import ROOT, check
from research.flutter.run import LOCAL, environment, invoke
from research.flutter.setup import HERE, LOCK, SDK, digest, fetch, local, put, verify
from research.xdisplay import new_destination, prepare, viewport

RUNTIME = LOCAL / "flutter-gtk"
ARCHIVE = "linux-x64-flutter-gtk.zip"
GTK = {
    "url": ("https://storage.googleapis.com/flutter_infra_release/flutter/"
            f"{LOCK['engine']}/linux-x64-debug/{ARCHIVE}"),
    "size": 17599672,
    "sha256": "bcad4abdc69870bdca2bddc176470e851113f3fcb2c69217b37f2d29bf583860",
}
LIBRARY = "libflutter_linux_gtk.so"
SHADERS = [
    ("material_ui/lib/shaders/ink_sparkle.frag", "packages/material_ui/shaders"),
    ("flutter/lib/src/material/shaders/ink_sparkle.frag", "shaders"),
    ("flutter/lib/src/widgets/shaders/stretch_effect.frag", "shaders"),
]
FONTS = {"NotoSansKR": "NotoSansKR.ttf", "MaterialIcons": "MaterialIcons-Regular.otf"}


def setup():
    verify()
    local(RUNTIME).mkdir(mode=0o700, exist_ok=True)
    fetch(ARCHIVE, spec=GTK, downloads=RUNTIME)
    print("Verified Flutter Linux debug", LOCK["flutterVersion"])


def resources(bundle, env):
    archive = local(RUNTIME / ARCHIVE)
    check(archive.is_file() and archive.stat().st_size == GTK["size"]
          and digest(archive).hex() == GTK["sha256"], "Run research.flutter.desktop --setup")
    with ZipFile(archive) as z:
        for name in (LIBRARY, "LICENSE.flutter_gtk.md"):
            put(bundle, "lib/" + name, z.read(name))
    notices = [*SDK.glob("LICENSE*"), *SDK.glob("*/LICENSE*"),
               SDK / "OFL.txt", SDK / "MaterialIcons_LICENSE.txt"]
    for notice in notices:
        if notice.is_file():
            put(bundle / "licenses", notice.relative_to(SDK), notice.read_bytes())
    put(bundle, "data/icudtl.dat", (SDK / "icudtl.dat").read_bytes())
    assets = bundle / "data/flutter_assets"
    manifest = []
    for family, file in FONTS.items():
        put(assets, "fonts/" + file, (SDK / file).read_bytes())
        manifest.append({"family": family, "fonts": [{"asset": "fonts/" + file}]})
    put(assets, "FontManifest.json", json.dumps(manifest).encode())
    for path, directory in SHADERS:
        src = SDK / path
        out = assets / directory / src.name
        out.parent.mkdir(parents=True, exist_ok=True)
        invoke([SDK / "impellerc", "--sksl", "--runtime-stage-gles", "--runtime-stage-gles3",
                "--runtime-stage-vulkan", "--iplr", f"--sl={out}",
                f"--spirv={bundle.parent / 'shader.spirv'}", f"--input={src}", "--input-type=frag",
                f"--include={src.parent}", f"--include={SDK / 'shader_lib'}"], env, "shaders")
        check(out.stat().st_size > 0, "No shader output")
    return assets


def compile_bundle(source, work):
    verify()
    env = environment(work / "compile")
    env.pop("FLUTTER_TEST")
    bundle = work / "bundle"
    assets = resources(bundle, env)
    invoke(["gcc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-pedantic",
            local(HERE / "preview.c"), "-o", bundle / "preview", "-L" + str(bundle / "lib"),
            "-Wl,-z,defs,-z,now,-z,relro,-rpath,$ORIGIN/lib", "-lflutter_linux_gtk",
            "-l:libgtk-3.so.0", "-l:libgio-2.0.so.0", "-l:libgobject-2.0.so.0", "-l:libglib-2.0.so.0"],
           env, "GTK launcher")
    shutil.copyfile(source, work / "main.dart")
    kernel = assets / "kernel_blob.bin"
    # Linux debug needs the linked platform and the app's actual main(), without WidgetTester.
    invoke([SDK / "dart-sdk/bin/dartaotruntime",
            SDK / "dart-sdk/bin/snapshots/frontend_server_aot.dart.snapshot",
            "--sdk-root", str(SDK / "flutter_patched_sdk") + "/", "--target=flutter",
            "-Ddart.vm.profile=false", "-Ddart.vm.product=false", "--enable-asserts",
            f"--packages={SDK / 'packages.json'}", f"--output-dill={kernel}", work / "main.dart"],
           env, "desktop compiler")
    check(kernel.stat().st_size > 0, "No compiled application")
    return bundle


def preview(source, width=360, height=720, *, title="Flutter", exercise=None,
            actions=None, press_ms=60, build=None, atspi=False, events=False):
    source = local(source)
    check(Path.cwd() == ROOT and source.name == "main.dart" and source.is_file(), "Run in app/ with main.dart")
    check(local(LOCAL).is_dir(), "Run Flutter setup")
    check(build is None or exercise is None, "Choose one output mode")
    check((actions is None and not atspi and not events) or exercise is not None,
          "Actions require --exercise on a private display")
    viewport([width, height])
    with TemporaryDirectory(dir=LOCAL, prefix="flutter-window-") as directory:
        work = Path(directory)
        if exercise is not None:
            display = prepare(work, exercise, width, height, actions, press_ms, gtk=True, atspi=atspi, events=events)
            bundle = compile_bundle(source, work)
            display.exercise([bundle / "preview", str(width), str(height), display.title], [bundle])
        elif build is not None:
            target = new_destination(build)
            bundle = compile_bundle(source, work)
            target.parent.mkdir(parents=True, exist_ok=True)
            bundle.rename(new_destination(target))
            print("Linux debug •", target.relative_to(ROOT) / "preview")
        else:
            check(os.getenv("DISPLAY") or os.getenv("WAYLAND_DISPLAY"), "A graphical session is required")
            bundle = compile_bundle(source, work)
            subprocess.run([bundle / "preview", str(width), str(height), title], check=True, cwd=ROOT)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", nargs="?", type=Path)
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument("--setup", action="store_true")
    mode.add_argument("--exercise", metavar="NEW_DIRECTORY", type=Path)
    mode.add_argument("--build", metavar="NEW_DIRECTORY", type=Path)
    cli.add_argument("--size", nargs=2, type=int)
    cli.add_argument("--title")
    cli.add_argument("--actions", type=Path)
    cli.add_argument("--atspi", action="store_true")
    cli.add_argument("--events", action="store_true", help="Include AT-SPI snapshots and event batches")
    cli.add_argument("--press-ms", type=int)
    args = cli.parse_args()
    check(args.exercise or (not args.atspi and not args.events and args.actions is None and args.press_ms is None),
          "Use --exercise for automated input")
    if args.setup:
        check(not (args.source or args.size or args.title), "Use --setup alone")
        setup()
        return
    check(args.source, "Provide a single main.dart")
    check(not args.build or not (args.size or args.title), "Pass size and title to the built executable")
    check(not args.exercise or not args.title, "Use --title only on interactive runs")
    actions = json.loads(local(args.actions).read_text()) if args.actions else None
    preview(args.source, *(args.size or [360, 720]), title=args.title or "Flutter",
            exercise=args.exercise, actions=actions, build=args.build, atspi=args.atspi, events=args.events,
            press_ms=60 if args.press_ms is None else args.press_ms)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as exc:
        raise SystemExit(str(exc)) from None
