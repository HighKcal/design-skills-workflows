"""Describe a crossing in registered renders. No hue names or minimum required area."""
from dataclasses import dataclass
from functools import reduce

from PIL import ImageChops, ImageFilter

from lab import check


@dataclass(frozen=True)
class Crossing:
    common: int
    inside: int
    distinct: int
    point: tuple | None
    samples: tuple


def crossing(paper, lower, upper, both, *, threshold=40):
    """Find an actual interior coordinate where the full and both single plates differ.

    Inputs must share exactly the same paper, placement, texture and pixel grid.
    The caller checks registration and compares the output to the unmodified original.
    """
    images = paper, lower, upper, both
    check(all(im.mode == "RGB" and im.size == paper.size for im in images),
          "Expected matching opaque RGB images")
    check(type(threshold) is int and 0 < threshold < 256, "Invalid threshold")

    def changed(x, y):
        delta = reduce(ImageChops.lighter, ImageChops.difference(x, y).split())
        return delta.point(lambda c: 255 if c >= threshold else 0)

    def count(mask):
        return mask.histogram()[255]

    overlap = ImageChops.darker(changed(paper, lower), changed(paper, upper))
    core = overlap.filter(ImageFilter.MinFilter(3))
    # Ignore the one-pixel frame where a crop may have cut a stroke in half.
    if min(core.size) <= 2:
        core.paste(0, (0, 0, *core.size))
    else:
        w, h = core.size
        for edge in ((0, 0, w, 1), (0, h-1, w, h), (0, 0, 1, h), (w-1, 0, w, h)):
            core.paste(0, edge)
    mask = reduce(ImageChops.darker, (changed(both, im) for im in images[:3]), core)
    total = count(mask)
    point, samples = None, ()
    if total:
        # Pick an inner example, not an interpolated average or an isolated antialias pixel.
        while True:
            thinner = mask.filter(ImageFilter.MinFilter(3))
            if not thinner.getbbox():
                break
            mask = thinner
        offset = mask.tobytes().index(255)
        point = (offset % paper.width, offset // paper.width)
        samples = tuple(im.getpixel(point) for im in images)
    return Crossing(count(overlap), count(core), total, point, samples)
