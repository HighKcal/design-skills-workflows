"""Qt-only calibration for two plate registration. No production UI or data needed."""
import unittest

from PySide6.QtGui import QImage, QColor
from research.cases.registration import Marks, compare_motion, residual


def render(drawing=(0, 0), cross=(0, 0), black=(0, 0)):
    # Deterministic ink patches. Coordinates don't depend on the code used to observe them.
    image = QImage(96, 32, QImage.Format_RGB32)
    image.fill(QColor("#fff8ef"))
    for i in range(-6, 7):
        for j in range(-6, 7):
            if i**2 + j**2 < 30:
                image.setPixelColor(16+i+drawing[0], 16+j+drawing[1], QColor("#e64b23"))
            if i == 0 or j == 0:
                image.setPixelColor(48+i+cross[0], 16+j+cross[1], QColor("#ee5029"))
                image.setPixelColor(80+i+black[0], 16+j+black[1], QColor("#202025"))
    return image


def read(image):
    return Marks.read(image, (0, 0, 32, 32), (32, 0, 32, 32), (64, 0, 32, 32))


class RegistrationTest(unittest.TestCase):
    def test_signed_corrections(self):
        for page, shift in [(6, (-4, 2)), (12, (3, -5)), (18, (0, 4)), (24, (-2, -3))]:
            self.assertEqual(residual(page, shift), (0, 0))
        self.assertEqual(residual(6, (-3, 2)), (1, 0))
        self.assertEqual(residual(6, (-1, 0)), (3, -2))
        with self.assertRaises(ValueError):
            residual(12, (0.3, -0.5))

    def test_observe_separate_marks(self):
        first = read(render())
        for step in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            delta = tuple(v * 3 for v in step)
            result = compare_motion(first, read(render(delta, delta)), step)
            self.assertEqual(result, {"drawing": delta, "register": delta, "fixed": (0, 0)})

    def test_false_successes_and_unmeasurable_region(self):
        start = read(render())
        forward, back, still = (2, 0), (-2, 0), (0, 0)
        for args in [(still, still), (forward, still), (still, forward), (back, back),
                     (forward, (4, 0)), (forward, forward, forward), ((2, 2), (2, 2))]:
            with self.subTest(args=args), self.assertRaises(AssertionError):
                compare_motion(start, read(render(*args)), (1, 0))
        with self.assertRaisesRegex(ValueError, "Insufficient"):
            Marks.read(render(), (1, 1, 3, 3), (32, 0, 32, 32), (64, 0, 32, 32))
