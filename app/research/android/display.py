"""Read the calibration windows on the *tested* 360 × 640 Android guest."""
import argparse
from pathlib import Path
import sys
import time

from PIL import Image

from lab import check
from research.android.guest import capture, monitor, scoped, session, touch


PATCHES = ("FF0000", "00FF00", "0000FF", "28344A")
SIZE = (360, 640)


def rgb(image):
    check(image.size == SIZE and image.mode == "RGB", "Expected a 360×640 RGB capture")
    return image.load()


def sample(pixels, x, y, radius=2):
    color = pixels[x, y]
    check(all(pixels[i, j] == color for j in range(y-radius, y+radius+1)
              for i in range(x-radius, x+radius+1)), "Patch is not uniform")
    return color


def palette(image):
    pixels = rgb(image)
    values = []
    for y in (202, 262, 322, 382):
        value = sample(pixels, 60, y)
        check(value != (25, 25, 25) and all(pixels[x, y+dy] == value
              for x, dy in ((21, 0), (97, 0), (60, -18), (60, 18)))
              and all(pixels[x, y+dy] == (25, 25, 25)
                      for x, dy in ((14, 0), (104, 0), (60, -25), (60, 25))), "Check palette geometry")
        values.append(bytes(value).hex().upper())
    values = tuple(values)
    exchanged = tuple(v[4:] + v[2:4] + v[:2] for v in PATCHES)
    return values, {PATCHES: "RGB", exchanged: "BGR"}.get(values, "unclassified")


def neutral(color):
    r, g, b = color
    check(r == g == b, "Expected a neutral pixel")
    return g


def markers(image):
    pixels = rgb(image)

    def group(start):
        bits = []
        for i in range(start, start+4):
            x = (i+1) * 40
            value = neutral(sample(pixels, x, 512, radius=6))
            check(value in (0, 255), "Missing bit")
            bits.append(value // 255)
        return sum(bit << i for i, bit in enumerate(bits))

    scene, reported = group(0), group(4)
    body = 25 if scene & 4 else 244
    check(all(neutral(pixels[x, 512]) == body for x in range(20, 360, 40)), "Body mismatch")
    return scene, reported


def bars(image):
    scene, reported = markers(image)
    pixels = image.load()
    top, bottom = (neutral(sample(pixels, x, y, 1)) for x, y in ((2, 3), (134, 619)))
    # A candidate stroke, not a clock reader. Inspect the screen as well.
    clock = max((neutral(pixels[x, y]) for x in range(4, 31) for y in range(6, 21)),
                key=lambda value: abs(value-top))
    buttons = [neutral(pixels[x, 616]) for x in (74, 179, 281)]
    return (scene, reported, top, clock, bottom, *buttons)


def record(folder):
    """The operator has opened scene 00 of the bars fixture in this disposable guest."""
    with monitor(folder) as (send, size):
        check(size == SIZE, "Check 360×640 session")
        check(not any(folder.glob("bars-*.png")), "Use a fresh session for a complete run")
        for i in range(32):
            if i:
                touch(send, size, [140, 390])
            time.sleep(1.1)
            path = capture(send, folder, f"bars-{i:02d}")
            with Image.open(path) as image:
                values = bars(image)
            print(i, *values, flush=True)
            check(values[0] == i % 16, f"Unexpected screen at {path.name}")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    ops = cli.add_subparsers(dest="op", required=True)
    ops.add_parser("record").add_argument("label")
    for op in ("palette", "bars"):
        ops.add_parser(op).add_argument("files", type=Path, nargs="+")
    args = cli.parse_args()
    if args.op == "record":
        record(session(args.label))
        return
    for path in args.files:
        with Image.open(scoped(path)) as im:
            print(path.name, *(palette(im) if args.op == "palette" else bars(im)))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, OSError) as error:
        sys.exit(f"Display • {error}")
