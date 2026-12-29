"""Extract the eleven predetermined screenshots, including two half-size reading probes."""
import argparse
from pathlib import Path

from lab import check
from research.cases.forum_frames import LARGE, SMALL, read_frames
from research.cases.forum_play import controls, program
from research.cases.forum_series import place
from research.compose.run import local
from research.cross import _size
from research.xdisplay import new_destination

PICKS = (("2pb4rk", "offscreen", SMALL,
          ((0, "output"), (0, "editor"), (1, "editor"), (2, "output"), (4, "editor"),
           (5, "editor"), (6, "output"))),
         ("4k4xnyok2p4p", "xcb", LARGE, ((7, "editor"), (8, "output"))))


def picks(source, target):
    console = controls(source)
    for route, platform, viewport, selections in PICKS:
        plan, ends = program(console, route, viewport)
        folder = place(local(target), True, platform, viewport, route)
        log = read_frames(folder, plan, viewport, platform, True)
        check(log[0]["qt"] == "6.12.1", "Check Qt version")
        for step, pane in selections:
            yield folder / f"{ends[step]:02}-{pane}.png"


def extract(source, series, target):
    from PySide6.QtCore import Qt
    from PySide6.QtGui import QImage

    target = new_destination(target)
    files = list(picks(source, series))
    target.mkdir(parents=True)
    for i, raw in enumerate(files, 1):
        view = target / f"{i:02}.png"
        with view.open("xb") as copy:
            copy.write(raw.read_bytes())
        check(_size(view) == _size(raw) and view.read_bytes() == raw.read_bytes(), "Check copy")
    for number, smaller in ((4, 10), (7, 11)):
        raw = QImage(str(files[number - 1]))
        check((raw.width(), raw.height()) == (960, 540), "Expected the full audience output")
        reduced = raw.scaled(480, 270, Qt.IgnoreAspectRatio, Qt.SmoothTransformation)
        view = target / f"{smaller:02}.png"
        check(reduced.save(str(view), "PNG") and _size(view) == (480, 270), "Check reading probe")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("series", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    extract(args.source, args.series, args.target)
    print(args.target)


if __name__ == "__main__":
    main()
