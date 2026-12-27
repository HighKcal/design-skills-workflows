"""Reference corrections in tenths of a millimetre. Observe printed marks separately."""
from dataclasses import dataclass
from math import hypot

SHIFT = {6: (4, -2), 12: (-3, 5), 18: (0, -4), 24: (2, 3)}


def residual(page, correction):
    """Difference from the fixed plate after a cumulative correction."""
    x, y = correction
    if type(x) is not int or type(y) is not int:
        raise ValueError("Use signed integer tenths")
    sx, sy = SHIFT[page]
    return sx + x, sy + y


def center(image, box, ink="red"):
    """Centroid of a single isolated mark in a reviewed box on a stationary canvas."""
    x, y, width, height = box
    if (min(x, y) < 0 or min(width, height) <= 0 or x + width > image.width()
            or y + height > image.height() or ink not in ("red", "black")):
        raise ValueError("Bad region or ink")
    sx = sy = count = 0
    for j in range(y, y + height):
        for i in range(x, x + width):
            r, g, b, a = image.pixelColor(i, j).getRgb()
            red = r > 130 and r > g + 54 and r > b + 50
            if a > 200 and (red if ink == "red" else max(r, g, b) < 110):
                sx += i + .5
                sy += j + .5
                count += 1
    if count < 4:
        raise ValueError("Insufficient matching ink. Inspect the render separately.")
    return sx / count, sy / count


@dataclass(frozen=True)
class Marks:
    drawing: tuple
    register: tuple
    fixed: tuple

    @classmethod
    def read(cls, image, drawing, register, fixed):
        return cls(center(image, drawing), center(image, register), center(image, fixed, "black"))

    def motion_to(self, after):
        return {name: tuple(b - a for a, b in zip(getattr(self, name), getattr(after, name)))
                for name in ("drawing", "register", "fixed")}


def compare_motion(before, after, step, tolerance=.85):
    """An application may choose any scale. Report motion in pixels, not physical accuracy."""
    dx, dy = step
    if abs(dx) + abs(dy) != 1 or dx * dy or tolerance <= 0:
        raise ValueError("Expected a single signed step on one axis")
    motion = before.motion_to(after)
    if hypot(*motion["fixed"]) > tolerance:
        raise AssertionError(("fixed plate moved", motion))
    for mark in ("drawing", "register"):
        x, y = motion[mark]
        if x * dx + y * dy <= 0 or abs(x * dy - y * dx) > tolerance:
            raise AssertionError(("unexpected direction", mark, motion))
    x, y = motion["drawing"]
    a, b = motion["register"]
    if hypot(x-a, y-b) > tolerance:
        raise AssertionError(("different steps", motion))
    return motion
