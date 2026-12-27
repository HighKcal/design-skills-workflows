"""Compare a moving occluder with an unchanged screen under a point light."""
from dataclasses import dataclass
from math import isfinite
from itertools import groupby

from PIL import Image, ImageChops

from lab import check


def _number(value):
    return type(value) in (int, float) and isfinite(value)


def magnification(distance, depth=120):
    """Distance from cloth, positive towards a point source at depth."""
    check(_number(distance) and _number(depth) and 0 <= distance < depth,
          "The object must be between the cloth and the light")
    return depth / (depth - distance)


def floor_position(screen_height, object_height=16, depth=120):
    """Inverse for an uncropped, visible top, light level with the base."""
    check(all(_number(n) and n > 0 for n in (screen_height, object_height, depth))
          and screen_height >= object_height, "Expected a full projected height")
    return depth * (1 - object_height / screen_height)


@dataclass(frozen=True)
class Change:
    """Only pixels darker than the reference by the specified amount. No object recognition."""
    mask: Image.Image
    cloth: tuple[float, float]

    @property
    def top(self):
        box = self.mask.getbbox()
        if box is None:
            return None
        return (self.mask.height - box[1]) * self.cloth[1] / self.mask.height

    def section(self, height):
        """Runs of darkened pixels at a height above the floor. Return edge pairs from centre."""
        width, tall = self.cloth
        check(_number(height) and 0 <= height < tall, "Height outside the screen")
        w, h = self.mask.size
        y = h - 1 - int(height * h / tall)
        pixels = self.mask.crop((0, y, w, y + 1)).tobytes()
        spans = []
        end = 0
        for value, run in groupby(pixels):
            first = end
            end += sum(1 for _ in run)
            if value:
                spans.append(((first - w / 2) * width / w, (end - w / 2) * width / w))
        return spans

    def shape_on_paper(self, height, distance, depth=120):
        """Back-project a visible, unobstructed section to the original paper's scale."""
        scale = magnification(distance, depth)
        return [(a / scale, b / scale) for a, b in self.section(height * scale)]


def _check_bounds(sample, rect):
    x0, y0, x1, y1 = rect
    check(all(type(n) is int for n in rect) and 0 <= x0 < x1 <= sample.width
          and 0 <= y0 < y1 <= sample.height, "Invalid cloth bounds")


def audience(sample, rect):
    """Hide surrounding labels for an unaided read. Preserve the on-screen size."""
    _check_bounds(sample, rect)
    patch = sample.crop(rect)
    frame = Image.new(sample.mode, sample.size, "#333333")
    frame.paste(patch, ((frame.width - patch.width) // 2, (frame.height - patch.height) // 2))
    return frame


def measure(reference, sample, rect, cloth=(100, 60), threshold=80):
    """Input images must use the same framing and a fixed, light background.

    rect is the cloth alone, in pixel coordinates, right/bottom exclusive. The
    caller must independently verify visibility, geometry and what changed.
    """
    check(reference.size == sample.size, "Different frame sizes")
    _check_bounds(sample, rect)
    check(type(threshold) is int and 1 <= threshold <= 255, "Invalid luma threshold")
    check(len(cloth) == 2 and all(_number(n) and n > 0 for n in cloth), "Invalid cloth")
    check(all(im.mode == "RGB" or (im.mode == "RGBA" and im.getextrema()[3][0] == 255)
              for im in [sample, reference]), "Expected opaque RGB frames")
    gain = ImageChops.subtract(reference.crop(rect).convert("L"), sample.crop(rect).convert("L"))
    mask = gain.point([255 if i >= threshold else 0 for i in range(256)])
    return Change(mask, cloth)
