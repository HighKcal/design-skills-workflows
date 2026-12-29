"""Measure successive inputs to a Qt Quick editor without saving PNGs between presses."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from time import monotonic_ns

from lab import ROOT, check
from research.qt_input import size, validate


def sequence(actions, viewport):
    size(viewport)
    check(type(actions) is list and 1 <= len(actions) <= 16, "Choose a short sequence")
    held = False
    for action in actions:
        check(type(action) is dict and len(action) == 1, "One input per step")
        op, arg = next(iter(action.items()))
        if op in ("press", "release"):
            check(held == (op == "release"), "Match press and release in order")
            validate({"click": arg}, viewport)
            held = not held
        else:
            validate(action, viewport)
            check(op in ("move", "key", "wait") or op == "click" and not held,
                  "Choose pointer, wait or key actions")
    check(not held, "Release the pointer")


def event_log():
    from PySide6.QtCore import QObject, QEvent

    class Events(QObject):
        def __init__(self):
            super().__init__()
            self.log = []
            self.start = monotonic_ns()

        def eventFilter(self, obj, event):
            kind = event.type()
            if kind in (QEvent.MouseButtonPress, QEvent.MouseButtonDblClick, QEvent.MouseButtonRelease,
                        QEvent.ShortcutOverride, QEvent.KeyPress, QEvent.KeyRelease):
                since = (monotonic_ns() - self.start) / 1e6
                detail = dict(ms=since, stamp=event.timestamp(), kind=kind.name)
                if kind in (QEvent.MouseButtonPress, QEvent.MouseButtonDblClick, QEvent.MouseButtonRelease):
                    detail["point"] = list(event.position().toTuple())
                else:
                    detail["key"] = event.key()
                    detail["repeat"] = event.isAutoRepeat()
                self.log.append(detail)
            return False

    return Events()


def dispatch(pair, action, delay, click_stamp=None):
    from PySide6.QtCore import QPoint, Qt
    from PySide6.QtTest import QTest
    from research.qt_pair import desktop, wait

    op, arg = next(iter(action.items()))
    if click_stamp is not None:
        check(op == "click" and not pair.x11, "Explicit click clock requires QTest")
        pair.check_views()
        point = QPoint(*arg)
        QTest.mousePress(pair.editor, Qt.LeftButton, Qt.NoModifier, point, click_stamp)
        QTest.mouseRelease(pair.editor, Qt.LeftButton, Qt.NoModifier, point, 1)
        wait(delay)
        return pair.check_views()
    if op not in ("press", "release"):
        return pair.act(action, delay)
    pair.check_views()
    if pair.x11:
        button = "mousedown" if op == "press" else "mouseup"
        desktop("xdotool", "mousemove", "--window", pair.editor.winId(), *arg, button, 1)
    else:
        send = QTest.mousePress if op == "press" else QTest.mouseRelease
        send(pair.editor, Qt.LeftButton, Qt.NoModifier, QPoint(*arg))
    wait(delay)
    pair.check_views()


def run(source, target, viewport, actions, gap, *, events, watch, stamp_gap):
    from PySide6.QtCore import qVersion
    from PySide6.QtGui import QGuiApplication
    from research.qt_pair import session, dimensions, wait

    target = Path(target)
    target.mkdir(parents=True)
    with session(source, viewport, observe=watch) as pair:
        before, first, initial = pair.sample()
        spy = event_log() if events else None
        if spy is not None:
            pair.editor.installEventFilter(spy)
        dispatches = []
        start = monotonic_ns()
        try:
            for i, action in enumerate(actions):
                dispatches.append((monotonic_ns() - start) / 1e6)
                stamp = None if stamp_gap is None else (stamp_gap - 1 if i else 1)
                dispatch(pair, action, gap if i + 1 < len(actions) else 300, stamp)
            wait(150)
            after, final, seen = pair.sample()
        finally:
            if spy is not None:
                pair.editor.removeEventFilter(spy)
        check(len(dispatches) == len(actions), "Incomplete sequence")
        if stamp_gap is not None and spy is not None:
            stamps = [item["stamp"] for item in spy.log if item["kind"] == "MouseButtonPress"]
            check(len(stamps) == 2 and stamps[1] - stamps[0] == stamp_gap, "Unexpected QTest timestamps")
        report = dict(platform=QGuiApplication.platformName(), qt=qVersion(), size=viewport,
                      output=dimensions(pair.output), stampGap=stamp_gap,
                      interval=QGuiApplication.styleHints().mouseDoubleClickInterval(),
                      distance=QGuiApplication.styleHints().mouseDoubleClickDistance(),
                      actions=actions, gap=gap, dispatch=dispatches, before=before, after=after,
                      events=spy.log if spy is not None else None)
        for label, images in (("start", first), ("end", final)):
            for pane, img in zip(("editor", "output"), images):
                check(img.save(str(target / f"{label}-{pane}.png"), "PNG"), "Failed to save a pane")
        for key, img in (initial | seen).items():
            check(img.save(str(target / f"frame-{key}.png"), "PNG"), "Failed to save a frame")
        (target / "report.json").write_text(json.dumps(report, ensure_ascii=False) + "\n")


def private():
    profile = Path(os.environ["PRIVATE_XVFB"])
    check(profile.is_relative_to(ROOT / ".local") and profile.resolve() == profile and
          os.environ.get("DISPLAY") == ":99" and
          (profile / "socket/studio").samefile("/tmp/studio"), "Use a private Qt desktop")
    os.environ.update(QT_QPA_PLATFORM="xcb", QT_QUICK_BACKEND="software",
                      QT_QUICK_CONTROLS_STYLE="Basic", QML_DISABLE_DISK_CACHE="1", QT_SCALE_FACTOR="1")
    sys.path.insert(0, str(ROOT / ".local/qt"))
    job = json.loads((profile / "trial.json").read_text())
    run(target=profile / "timing", **job)


def record(source, target, viewport, actions, gap, *, x11=False, events=False, watch=False, stamp_gap=None):
    from research.xdisplay import new_destination, prepare
    from research.compose.run import local

    sequence(actions, viewport)
    check(type(gap) is int and 1 <= gap <= 1000, "Choose a gap between 1 and 1000 ms")
    if stamp_gap is not None:
        check(not x11 and type(stamp_gap) is int and 2 <= stamp_gap <= 2000 and len(actions) == 2
              and all("click" in a for a in actions), "Use QTest, two clicks and a 2–2000 ms timestamp gap")
    source, target = local(source), new_destination(target)
    check(source.suffix == ".qml" and source.is_file(), "Choose a local QML app")
    job = dict(source=str(source), viewport=viewport, actions=actions, gap=gap,
               events=events, watch=watch, stamp_gap=stamp_gap)
    if x11:
        with TemporaryDirectory(dir=ROOT / ".local") as work:
            screen = prepare(work, target, *viewport, None, 60)
            (screen.profile / "trial.json").write_text(json.dumps(job))
            assets = [ROOT / ".local/qt", ROOT / "lab.py", Path(__file__),
                      ROOT / "research/qt_pair.py", ROOT / "research/qt_input.py",
                      ROOT / "research/quick.py", source]
            cmd = [*screen.python_command(assets), "-m", "research.qt_cadence", "_private"]
            subprocess.run(cmd, cwd=ROOT, timeout=130, check=True)
            check(not target.exists(), "Check private display output")
            target.parent.mkdir(parents=True, exist_ok=True)
            (screen.profile / "timing").rename(target)
    else:
        run(target=target, **job)
    return json.loads((target / "report.json").read_text())


def main():
    if sys.argv[1:] == ["_private"]:
        return private()
    from research.compose.run import local
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("actions", type=Path)
    parser.add_argument("--size", type=int, nargs=2, default=[1120, 720])
    parser.add_argument("--gap", type=int, default=50)
    parser.add_argument("--x11", action="store_true")
    parser.add_argument("--events", action="store_true")
    parser.add_argument("--stamp-gap", type=int, help="Explicit QTest press-to-press event delta in ms")
    parser.add_argument("--watch", action="store_true")
    args = parser.parse_args()
    actions = json.loads(local(args.actions).read_text())
    result = record(args.source, args.target, args.size, actions, args.gap,
                    x11=args.x11, events=args.events, watch=args.watch, stamp_gap=args.stamp_gap)
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
