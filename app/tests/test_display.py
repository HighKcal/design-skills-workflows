import unittest

from PIL import Image, ImageDraw

from research.android.display import bars, palette


class DisplayTest(unittest.TestCase):
    @staticmethod
    def patches(colors):
        im = Image.new("RGB", (360, 640), "#191919")
        draw = ImageDraw.Draw(im)
        for y, color in zip((202, 262, 322, 382), colors):
            draw.rectangle((18, y-21, 100, y+21), fill=color)
        return im

    def test_known_palette_orders_and_bad_controls(self):
        normal = self.patches(["#ff0000", "#00ff00", "#0000ff", "#28344a"])
        reverse = self.patches(["#0000ff", "#00ff00", "#ff0000", "#4a3428"])
        other = self.patches(["#0000ff", "#00ff00", "#ff0000", "#28344a"])
        self.assertEqual(palette(normal)[1], "RGB")
        self.assertEqual(palette(reverse)[1], "BGR")
        self.assertEqual(palette(other)[1], "unclassified")
        for x, y in ((58, 200), (14, 262), (97, 382)):
            bad = normal.copy()
            bad.putpixel((x, y), (3, 2, 1))
            with self.assertRaises(ValueError):
                palette(bad)
        with self.assertRaises(ValueError):
            palette(Image.new("RGB", (360, 640), "#191919"))

    @staticmethod
    def meter(scene, reported):
        bg = "#191919" if scene & 4 else "#f4f4f4"
        im = Image.new("RGB", (360, 640), bg)
        draw = ImageDraw.Draw(im)
        for n in range(8):
            x = 40 * (n + 1)
            lit = (scene | (reported << 4)) & (1 << n)
            draw.rectangle((x-7, 505, x+6, 518), fill="white" if lit else "black")
        draw.line((8, 9, 9, 19), fill="black" if scene & 2 else "white")
        draw.rectangle((0, 592, 359, 639), fill="#a9a9a9")
        for x, color in zip((74, 179, 281), ("white", "black", "#808080")):
            draw.rectangle((x-3, 612, x+3, 620), fill=color)
        return im

    def test_read_back_independently_of_request(self):
        for scene in range(16):
            for answer in range(16):
                top = 25 if scene & 4 else 244
                clock = 0 if scene & 2 else 255
                self.assertEqual(bars(self.meter(scene, answer)),
                                 (scene, answer, top, clock, 169, 255, 0, 128))

    def test_malformed_or_unexpected_surface(self):
        good = self.meter(5, 1)
        for point, value in (((40, 513), (55, 55, 55)), ((134, 619), (1, 4, 5)),
                             ((20, 512), (244, 244, 244)), ((74, 616), (10, 10, 20))):
            wrong = good.copy()
            wrong.putpixel(point, value)
            with self.assertRaises(ValueError):
                bars(wrong)
        for im in (good.crop((0, 0, 360, 590)), good.convert("RGBA"), Image.new("RGB", good.size)):
            with self.assertRaises(ValueError):
                bars(im)
