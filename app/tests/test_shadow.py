"""A correct top does not imply a correctly scaled or legible silhouette."""
import unittest
from PIL import Image

from research.cases.shadow import audience, floor_position, magnification, measure


# 4 px/cm. A flat occluder and two 1 cm strips separated by 2 cm.
FRAME = (8, 5, 408, 245)


def cloth(height, span, *, occlusion=30):
    im = Image.new("RGB", (416, 250), "#3a3541")
    im.paste("#ded8c4", FRAME)
    for a, b in [(-2, -1), (1, 2)]:
        im.paste("#171422", (208 + round(a * span * 4), max(5, 245 - round(height * 4)),
                             208 + round(b * span * 4), 245))
    im.paste("#171422", (8, 245 - round(occlusion * 4), 408, 245))
    return im


class ShadowTest(unittest.TestCase):
    def test_forward_inverse_and_clipping(self):
        for d, expected in [(0, 16), (56, 30), (60, 32), (72, 40), (80, 48), (88, 60)]:
            self.assertAlmostEqual(16 * magnification(d), expected)
            self.assertAlmostEqual(floor_position(expected), d)
        ref = cloth(16, 1)
        near = measure(ref, cloth(80, 5), FRAME)
        self.assertEqual(near.top, 60)
        self.assertNotEqual(floor_position(near.top), 96)  # Clipped at top, distance unknowable here.
        self.assertAlmostEqual(floor_position(80), 96)

    def test_flat_edges_are_a_baseline_only(self):
        for ridge in [30, 31, 32]:
            ref = cloth(16, 1, occlusion=ridge)
            current = cloth(32, 2, occlusion=ridge)
            delta = measure(ref, current, FRAME)
            self.assertEqual(delta.top, 32 if ridge < 32 else None)
            self.assertFalse(delta.section(24))
        self.assertEqual(measure(cloth(16, 1), cloth(30, 1.875), FRAME).top, None)

    def test_constant_width_passes_a_height_check(self):
        ref = cloth(16, 1)
        # A stretched image passes at 60 cm and also has the correct top at 72 cm.
        correct = measure(ref, cloth(40, 2.5), FRAME)
        stretched = measure(ref, cloth(40, 2), FRAME)
        self.assertEqual(correct.top, stretched.top)
        self.assertEqual(correct.shape_on_paper(15, 72), [(-2, -1), (1, 2)])
        self.assertEqual(correct.shape_on_paper(15, 72),
                         measure(ref, cloth(48, 3), FRAME).shape_on_paper(15, 80))
        self.assertNotEqual(correct.shape_on_paper(15, 72), stretched.shape_on_paper(15, 72))

    def test_an_unrelated_mark_can_defeat_the_top_test(self):
        ref = cloth(16, 1)
        moved = cloth(32, 2)
        moved.putpixel((9, 10), (0, 0, 0))
        noisy = measure(ref, moved, FRAME)
        self.assertGreater(noisy.top, 58)
        self.assertEqual(len(noisy.section(31)), 2)
        self.assertFalse(noisy.section(33))

    def test_grey_on_grey_needs_a_separate_check(self):
        ref = cloth(16, 1)
        current = ref.copy()
        current.paste("#bcb6a2", (202, 85, 214, 115))
        self.assertIsNone(measure(ref, current, FRAME).top)
        self.assertEqual(measure(ref, current, FRAME, threshold=30).top, 40)

    def test_preserve_screen_pixels_without_app_labels(self):
        full = Image.new("RGB", (540, 300), "#ff0011")
        test = cloth(40, 2.5).crop(FRAME)
        full.paste(test, (118, 55))
        only = audience(full, (118, 55, 518, 295))
        self.assertEqual(only.size, full.size)
        self.assertEqual(only.crop((70, 30, 470, 270)).tobytes(), test.tobytes())
        self.assertEqual(only.getpixel((500, 80)), (51, 51, 51))
        self.assertNotIn((255, 0, 17), [c for _, c in only.getcolors()])

    def test_an_ear_can_disappear_again(self):
        # A blade crosses the silhouette as the same paper point moves sideways.
        def visible(distance):
            scale = magnification(distance)
            return all(16 * scale > (41 if 4.5 <= x * scale <= 5.4 else 30) for x in (1.9, 2, 2.1))

        self.assertEqual([visible(d) for d in (60, 72, 76)], [True, False, True])

    def test_ray_intersection_and_bad_interpolations(self):
        # Independently intersect all screen rays with the paper, at each pixel centre.
        sky = [(x / 4, y / 4) for x in (i + .5 for i in range(-200, 200))
               for y in (j + .5 for j in range(120, 240)) if y / 4 > (36 if 2.5 <= x / 4 <= 7.5 else 30)]

        def rays(d):
            answer = set()
            for i, (x, y) in enumerate(sky):
                u, v = abs(x - x * d / 120), y - y * d / 120
                if (u <= 3 and v <= 10) or (1.5 <= u <= 2.5 and 10 <= v <= 16):
                    answer.add(i)
            return answer

        def projected(width, height, trim=0):
            return {i for i, (x, y) in enumerate(sky)
                    if (abs(x) <= 3 * width and trim * height <= y <= 10 * height) or
                    (1.5 * width <= abs(x) <= 2.5 * width and 10 * height <= y <= 16 * height)}

        differences = []
        for d in [60, 72, 80, 84]:
            correct = rays(d)
            k = magnification(d)
            self.assertEqual(projected(k, k), correct)
            reverse, linear = 120 / d, 2 + (d - 60) / 20
            variants = [projected(reverse, reverse), projected(linear, linear),
                        projected(2, k), projected(k, k, 9.5)]
            differences.append([len(correct ^ mask) for mask in variants])
        self.assertEqual(differences, [[0, 0, 0, 0], [560, 232, 448, 0],
                                       [1440, 0, 1920, 0], [2750, 742, 3500, 420]])

    def test_preconditions(self):
        ref = cloth(16, 1)
        for distance in (True, 120, -1, 500, float("nan"), float("inf")):
            with self.assertRaises(ValueError):
                magnification(distance)
        for height in [0, -1, 15.99, None, True]:
            with self.assertRaises(ValueError):
                floor_position(height)
        for im in [Image.new("RGBA", ref.size), Image.new("RGB", (50, 40))]:
            with self.assertRaises(ValueError):
                measure(ref, im, FRAME)
        for rect in [(-1, 0, 400, 240), (0, 0, 500, 500), (0, 50, 50, 50)]:
            with self.assertRaises(ValueError):
                measure(ref, ref, rect)
        for height in (-1, 60, float("inf")):
            with self.assertRaises(ValueError):
                measure(ref, ref, FRAME).section(height)
