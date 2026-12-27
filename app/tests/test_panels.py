import unittest
from itertools import product

from PIL import Image

from research.cases.panels import artwork, find_phrase, line_parts, lines_in_view


OPTIONS = {"first": range(3), "second": range(3)}
REGION = (0, 0, 24, 24)


def samples(*, stuck=False, swapped=False):
    frames = {}
    for a, b in product(range(3), repeat=2):
        image = Image.new("RGB", (24, 32), "white")
        image.paste("blue", (1+a*4, 1, 4+a*4, 9))
        k = 0 if stuck else 2-b if swapped else b
        image.paste("red", (12+k*3, 12, 15+k*3, 20))
        image.paste("black", (1+b*3, 25, 4+b*3, 30))
        frames[a, b] = image
    return frames


class Panels(unittest.TestCase):
    def test_different_captions_cannot_hide_an_unchanged_object(self):
        frames = samples(stuck=True)
        self.assertEqual(artwork(frames, (0, 0, 24, 32), **OPTIONS), [])
        duplicates = artwork(frames, REGION, **OPTIONS)
        self.assertEqual(len(duplicates), 9)
        self.assertTrue(all(a == c and b != d for (a, b), (c, d) in duplicates))

    def test_unique_frames_cannot_prove_the_right_illustration(self):
        self.assertEqual(artwork(samples(), REGION, **OPTIONS), [])
        self.assertEqual(artwork(samples(swapped=True), REGION, **OPTIONS), [])

    def test_rejects_empty_rect_missing_item_and_wrong_size(self):
        frames = samples()
        with self.assertRaises(ValueError):
            artwork(frames, (0, 0, 0, 2), **OPTIONS)
        frames[0, 1] = frames[0, 1].resize((12, 16))
        with self.assertRaises(ValueError):
            artwork(frames, REGION, **OPTIONS)
        del frames[0, 1]
        with self.assertRaises(ValueError):
            artwork(frames, REGION, **OPTIONS)

    def test_read_line_ends_in_utf16_with_trailing_spaces_and_blank_lines(self):
        label = dict(text="별🌙 하나\n\n끝\n", lines=5, lineEnds=[4, 7, 8, 10, 10], ellipsis=0)
        self.assertEqual(line_parts(label), ["별🌙 ", "하나\n", "\n", "끝\n", ""])
        self.assertEqual(line_parts(dict(text="", lines=1, lineEnds=[0], ellipsis=0)), [""])
        for change in [dict(ellipsis=1), dict(lines=3), dict(lineEnds=[2, 7, 8, 10, 10]),
                       dict(lineEnds=[4, 3, 8, 10, 10]), dict(lineEnds=[4, 7, 8, 9, 11]),
                       dict(lines=1, lineEnds=[9]), dict(lineEnds=None)]:
            self.assertIsNone(line_parts({**label, **change}))

    def test_editable_text_is_not_reading_output_and_layout_may_be_unknown(self):
        phrase = '별 하나🌙\n\n마지막 줄.'
        node = dict(text=phrase, layoutEnd=len(phrase)+1, ellipsis=0, intersects=True,
                    lastLineInView=True, lastBaselineInView=True)
        editor = dict(node,selection=[0,0])
        scene = {"views":[editor, dict(node,text=phrase.replace('\n\n','\n'))]}
        self.assertEqual(find_phrase(scene, phrase, editing=True), [editor])
        self.assertEqual(find_phrase(scene, phrase, editing=False), [])
        self.assertTrue(lines_in_view(node))
        for change in ({"lastLineInView":False}, {"lastBaselineInView":False},
                       {"intersects":False}, {"layoutEnd":len(phrase)}, {"ellipsis":1}):
            self.assertFalse(lines_in_view({**node, **change}))
        self.assertIsNone(lines_in_view({"text":phrase}))
