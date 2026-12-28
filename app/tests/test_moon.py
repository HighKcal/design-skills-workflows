"""Regressions found after the anonymous picture-book review."""
from itertools import product
import unittest

from research.cases.moon import LAYOUTS, PATH, TEA, below_picture, grid, page_mode, rewrite
from research.cases.moon_history import DRAFT, STORIES, plan
from research.cases.panels import find_phrase


def button(text, **overrides):
    return dict({"text": text, "enabled": True, "clickable": True, "intersects": True}, **overrides)


def caption(*controls):
    return {"views": [{"text": TEA}, *controls]}


class Moon(unittest.TestCase):
    def test_repeated_caption_does_not_identify_a_finished_page(self):
        read = caption(button("장면 고치기"))
        question = caption(button("계속 고치기"), button("버리고 돌아가기"))
        editor = caption(dict(text=TEA, selection=[3, 3]), button("함께 보기"))
        for scene, mode in ((read, "read"), (question, "confirm"), (editor, "edit")):
            self.assertEqual(len(find_phrase(scene, TEA, editing=False)), 1)
            self.assertEqual(page_mode(scene), mode)
        self.assertEqual(page_mode(caption(button(None, label="다른 장면 만들기"))), "read")

    def test_hidden_ambiguous_or_incomplete_controls_are_inconclusive(self):
        for data in [
            caption(), caption(button("계속 고치기")), caption(button("함께 보기")),
            caption(button("장면 고치기", enabled=False)), caption(button("장면 고치기", intersects=False)),
            caption(button("장면 고치기"), button("버리고 돌아가기")),
            caption(button("장면 고치기"), dict(text=TEA, selection=[0, 2])),
            caption(button("장면 고치기", selection=[0, 0])),
        ]:
            with self.subTest(scene=data):
                self.assertIsNone(page_mode(data))

    def test_resume_and_late_edit(self):
        back = button("버리고 돌아가기")
        simple = button("수정만 버리기")
        self.assertEqual(page_mode(caption(button("계속 쓰기"), back)), "confirm")
        self.assertEqual(page_mode(caption(button("계속 쓰기"), simple)), "confirm")
        self.assertIsNone(page_mode(caption(button("계속 쓰기"), simple, back)))
        self.assertIsNone(page_mode(caption(button("계속 쓰기"), button("계속 고치기"), back)))
        self.assertIsNone(page_mode(caption(button("계속 쓰기"), button("장면 고치기"))))
        steps = rewrite(LAYOUTS["book"][0], "꽃🌙", "찻잔")
        self.assertEqual(steps[1], {"select": [0, 3]})

    def test_draft_and_heading_are_not_the_caption_under_the_picture(self):
        art = dict(rect=[0, 58, 410, 524])
        spoken = dict(text=TEA, rect=[0, 582, 410, 58])
        alternatives = [
            dict(text=TEA, rect=[0, 0, 410, 58]),
            dict(text=TEA, rect=[426, 508, 318, 47]),
            dict(text=TEA, rect=[410, 582, 350, 58]),
            dict(text=TEA, rect=[16, 582, 160, 52]),
        ]
        self.assertEqual(below_picture([*alternatives, spoken], art), [spoken])
        self.assertFalse(below_picture(alternatives, art))

    def test_independent_edits_distinguish_previous_page_from_one_undo(self):
        for story, (friend, gift, text) in STORIES.items():
            with self.subTest(story=story):
                steps = plan(story)
                self.assertEqual(steps["check"], [{"tap": [73, 520]}])
                before = steps["prefix"]
                self.assertEqual([e["commit"] for e in before if "commit" in e], [text, DRAFT])
                self.assertNotEqual(text, DRAFT)
                self.assertEqual(before[-3:], [
                    {"commit": DRAFT}, {"tap": [289, 332]}, {"tap": [288, 445]}])
                if story == "words":
                    self.assertEqual((friend, gift), (2, 2))
                else:
                    self.assertNotIn(2, (friend, gift))

    def test_each_gesture_changes_only_one_object(self):
        self.assertEqual(set(PATH), set(product(range(3), repeat=2)))
        for layouts in LAYOUTS.values():
            for layout in layouts:
                scripts = grid(layout)
                self.assertEqual(len({s["shot"] for s in scripts if "shot" in s}), 18)
                choices = [s["tap"] for s in scripts if "tap" in s
                           and tuple(s["tap"]) not in (layout.edit, layout.read)]
                self.assertEqual(len(choices), 8)
                for (a, b), (x, y), point in zip(PATH, PATH[1:], choices):
                    self.assertEqual((a != x) + (b != y), 1)
                    expected = (x, layout.friend) if a != x else (y, layout.gift)
                    self.assertEqual(point, [layout.columns[expected[0]], expected[1]])


if __name__ == "__main__":
    unittest.main()
