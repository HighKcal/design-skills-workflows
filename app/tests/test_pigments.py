"""Cases where a special color or a large count gives the wrong answer."""
import unittest

from PIL import Image, ImageChops

from research.cases.pigments import crossing

P, A, B = (252, 245, 230), (28, 58, 126), (210, 57, 16)
C, GRAY = (95, 15, 68), (45, 45, 45)


def swatches(colour=C, width=9):
    paper = Image.new("RGB", (30, 24), P)
    lower, upper = paper.copy(), paper.copy()
    lower.paste(A, (2, 3, 18, 15))
    upper.paste(B, (18-width, 6, 28, 18))
    both = lower.copy()
    both.paste(B, (18-width, 6, 28, 18))
    both.paste(colour, (18-width, 6, 18, 15))
    return paper, lower, upper, both


class Pigments(unittest.TestCase):
    def test_actual_samples_and_gray_are_separate_from_hue_judgment(self):
        for colour in (C, GRAY):
            for threshold in (24, 40):
                result = crossing(*swatches(colour), threshold=threshold)
                self.assertEqual((result.common, result.inside, result.distinct), (81, 49, 49))
                self.assertEqual(result.point, (13, 10))
                self.assertEqual(result.samples, (P, A, B, colour))

    def test_decoration_and_opaque_top(self):
        frames = swatches(B)
        for frame in frames:
            frame.paste(C, (1, 19, 8, 23))
        result = crossing(*frames)
        self.assertEqual(result.inside, 49)
        self.assertEqual(result.distinct, 0)
        self.assertIsNone(result.point)
        self.assertEqual(result.samples, ())

    def test_identical_final_can_have_different_underlying_marks(self):
        frames = swatches()
        full = frames[-1].copy()
        for frame in frames[:3]:
            frame.paste(C, (9, 6, 18, 15))
        self.assertEqual(full.tobytes(), frames[-1].tobytes())
        self.assertEqual(crossing(*frames).common, 0)

    def test_no_interior_is_not_no_crossing(self):
        result = crossing(*swatches(width=1))
        self.assertEqual((result.common, result.inside, result.distinct), (9, 0, 0))

    def test_moved_texture_is_a_false_positive(self):
        p, a, b, full = swatches(B)
        for plate in (b, full):
            plate.paste((240, 160, 118), (12, 8, 14, 12))
        self.assertEqual(crossing(p, a, b, full).distinct, 0)
        shifted = ImageChops.offset(b, 2, 0)
        self.assertEqual(crossing(p, a, shifted, full).distinct, 16)

    def test_frame_and_channel_threshold(self):
        for n, count in ((1, 0), (2, 0), (3, 1), (9, 49)):
            frames = tuple(Image.new("RGB", (n, n), c) for c in (P, A, B, C))
            self.assertEqual(crossing(*frames).distinct, count)
        frames = swatches((210, 97, 16))  # Differs from the upper ink by 40 in one channel.
        self.assertEqual(crossing(*frames, threshold=40).distinct, 49)
        self.assertEqual(crossing(*frames, threshold=41).distinct, 0)

    def test_reject_invalid_comparisons(self):
        paper, a, b, both = swatches()
        for other in (both.convert("RGBA"), both.crop((0, 0, 25, 24))):
            with self.assertRaises(ValueError):
                crossing(paper, a, b, other)
        with self.assertRaises(ValueError):
            crossing(paper, a, b, both, threshold=0)
