"""Record one or two Qt Quick windows in offscreen software mode or a private Xvfb."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from lab import ROOT, check
from research.qt_input import size as valid_size, validate


def run(source, target, size, actions, observe=True, delay=200, single=False):
    from PySide6.QtCore import qVersion
    from PySide6.QtGui import QGuiApplication
    from research.qt_pair import session, dimensions

    check(type(actions) is list and len(actions) <= 100, "Use at most 100 actions")
    check(type(delay) is int and 1 <= delay <= 5000, "Check wait after input")
    target.mkdir(parents=True)
    seen = set()

    def write(filename, image):
        if filename not in seen:
            check(image.save(str(target / filename), "PNG"), "Image write failed")
            seen.add(filename)

    with session(source, size, observe=observe, single=single) as pair:
        names = ("editor",) if single else ("editor", "output")
        with (target / "steps.jsonl").open("x") as log:
            for i, action in enumerate([None, *actions]):
                if i:
                    pair.act(action, delay)
                report, images, frames = pair.sample()
                for label, picture in zip(names, images, strict=True):
                    write(f"{i:02}-{label}.png", picture)
                for code, image in frames.items():
                    write(f"frame-{code}.png", image)
                entry = dict(step=i, action=action, platform=QGuiApplication.platformName(),
                             qt=qVersion(), size=dimensions(pair.editor),
                             second=None if single else dimensions(pair.output),
                             delay=delay, **report)
                print(json.dumps(entry, ensure_ascii=False), file=log, flush=True)


def private_job():
    profile = Path(os.environ["PRIVATE_XVFB"])
    check(profile.is_relative_to(ROOT / ".local") and profile.resolve() == profile and
          os.environ.get("DISPLAY") == ":99" and
          (profile / "socket/studio").samefile("/tmp/studio"), "Use a private Qt desktop")
    os.environ.update(QT_QPA_PLATFORM="xcb", QT_QUICK_BACKEND="software",
                      QT_QUICK_CONTROLS_STYLE="Basic", QML_DISABLE_DISK_CACHE="1", QT_SCALE_FACTOR="1")
    sys.path.insert(0, str(ROOT / ".local/qt"))
    job = json.loads((profile / "qt.json").read_text())
    run(target=profile / "qt", **job)


def record(source, target, size, actions, *, x11=False, observe=True, delay=200, single=False):
    from research.xdisplay import new_destination, prepare
    from research.compose.run import local

    source, target = local(source), new_destination(target)
    check(source.suffix == ".qml" and source.is_file(), "Choose one reviewed local QML file")
    valid_size(size)
    check(type(actions) is list and len(actions) <= 100, "Use at most 100 actions")
    check(type(delay) is int and 1 <= delay <= 5000, "Check wait after input")
    bounds = size
    for action in actions:
        op, arg = validate(action, bounds)
        if op == "resize":
            bounds = arg
    if not x11:
        run(source, target, size, actions, observe, delay, single)
        return
    with TemporaryDirectory(dir=ROOT / ".local") as work:
        job = prepare(work, target, *size, None, 60)
        check(os.access("/usr/bin/xmodmap", os.X_OK), "Expected xmodmap in the virtual display")
        args = dict(source=str(source), size=size, actions=actions, observe=observe,
                    delay=delay, single=single)
        (job.profile / "qt.json").write_text(json.dumps(args))
        assets = [ROOT / ".local/qt", ROOT / "lab.py", Path(__file__),
                  ROOT / "research/qt_pair.py", ROOT / "research/qt_input.py",
                  ROOT / "research/quick.py", source]
        cmd = [*job.python_command(assets), "-m", "research.qt_stage", "_private"]
        subprocess.run(cmd, cwd=ROOT, timeout=620, check=True)
        check(not target.exists(), "Check private display output")
        target.parent.mkdir(parents=True, exist_ok=True)
        (job.profile / "qt").rename(target)


def main():
    if sys.argv[1:] == ["_private"]:
        return private_job()
    from research.compose.run import local
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--size", type=int, nargs=2, default=[1120, 720])
    parser.add_argument("--actions", type=Path)
    parser.add_argument("--delay", type=int, default=200)
    parser.add_argument("--x11", action="store_true")
    parser.add_argument("--single", action="store_true")
    parser.add_argument("--no-watch", action="store_true")
    args = parser.parse_args()
    actions = json.loads(local(args.actions).read_text()) if args.actions else []
    record(args.source, args.target, args.size, actions, x11=args.x11,
           observe=not args.no_watch, delay=args.delay, single=args.single)
    print(args.target / "steps.jsonl")


if __name__ == "__main__":
    main()
