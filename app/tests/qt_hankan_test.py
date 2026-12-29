"""Exercise the standalone forum desk with bash research/env.sh qt -m unittest tests.qt_hankan_test."""
import json
from pathlib import Path
import tempfile
import unittest

from PySide6.QtGui import QGuiApplication, QInputMethodEvent

from research.cases.forum_frames import solid_black
from research.qt_cadence import dispatch
from research.qt_letters import probe, query
from research.qt_pair import digest, screen, session, wait
from research.qt_stage import record

APP = Path("examples/han-kan/Main.qml")
SMALL = [1120, 720]
LARGE = [1360, 820]
OPENING = ("이현", "모퉁이책방")
CORRECTION = ("이현우", "모퉁이 독립책방")
SPEAKER = ("서도윤", "낮은담 건축사사무소")
REMOTE = ("서도연", "골목문화연구소")
MIX = {"compose": {"commit": "한", "preedit": "ㅂ"}}


def act(pair, *actions, delay=52):
    for action in actions:
        pair.act({"key": action} if isinstance(action, str) else action, delay)


def lines(win):
    return [r["text"] for r in query(win) if r["shown"]]


class ForumDeskTests(unittest.TestCase):
    def assert_card(self, pair, card):
        self.assertEqual(lines(pair.output), ["한 칸의 도시", *card])
        self.assertEqual(pair.output.size().toTuple(), (960, 540))
        return digest(screen(pair.output))

    def test_correct_in_black_then_return_and_advance(self):
        with session(APP, SMALL) as p:
            original = self.assert_card(p, OPENING)
            act(p, "CTRL+4", "F8", "F2", {"text": CORRECTION[0]}, "TAB",
                {"text": CORRECTION[1]}, "F5")
            self.assertEqual(p.sample()[0]["output"], solid_black())
            self.assertEqual(p.editor.property("pick"), 0)
            self.assertEqual(p.editor.property("next"), 3)
            wait(520)
            act(p, "F8")
            self.assertEqual(self.assert_card(p, OPENING), original)
            act(p, "F5")
            fixed = self.assert_card(p, CORRECTION)
            self.assertNotEqual(original, fixed)
            self.assertEqual(p.editor.property("pick"), 3)
            wait(520)
            act(p, "F5")
            self.assert_card(p, REMOTE)
            act(p, "CTRL+1", "F5")
            self.assertEqual(self.assert_card(p, CORRECTION), fixed)

    def test_commit_keeps_the_other_field_and_the_other_person(self):
        with session(APP, SMALL) as p:
            original = self.assert_card(p, OPENING)
            act(p, "F3", {"preedit": "ㅎ"}, MIX, "F5", {"text": "빛"}, "TAB",
                {"preedit": "ㄱ"}, {"text": "골목"})
            editor = lines(p.editor)
            self.assertIn("한빛 보내기", editor)
            self.assertIn("골목", editor)
            act(p, "CTRL+Z")
            self.assertNotIn("골목", lines(p.editor))
            self.assertIn("한빛 보내기", lines(p.editor))
            # A shared input can contain the same text for two different speakers.
            act(p, "CTRL+4", "F3", {"text": "한빛"}, "CTRL+2", "CTRL+Y")
            self.assertIn("골목", lines(p.editor))
            act(p, "CTRL+4", "CTRL+Z")
            self.assertIn("서도연 보내기", lines(p.editor))
            act(p, "CTRL+2")
            self.assertEqual(original, self.assert_card(p, OPENING))
            act(p, {"click": [940, 450]})
            self.assert_card(p, ("한빛", "골목"))

    def test_cancel_preedit_keeps_the_prior_commit(self):
        with session(APP, LARGE) as p:
            original = self.assert_card(p, OPENING)
            act(p, "F2", MIX, {"preedit": ""})
            self.assertIn("한 보내기", lines(p.editor))
            act(p, "CTRL+A", {"preedit": "ㄱ"}, {"preedit": ""})
            self.assertIn("한 보내기", lines(p.editor))
            act(p, "TAB", "END", "SHIFT+LEFT", {"preedit": "ㅊ"}, {"preedit": ""})
            self.assertEqual(QGuiApplication.focusObject().property("selectedText"), "방")
            self.assertEqual(self.assert_card(p, OPENING), original)
            act(p, "F5")
            self.assert_card(p, ("한", "모퉁이책방"))

    def test_empty_marks_and_long_lines_do_not_replace_the_slide(self):
        with session(APP, SMALL) as p:
            original = self.assert_card(p, OPENING)
            for keys in (("F3",), ("F3", "TAB")):
                for value in (" ", "\u180b", "\u3164", "\u2800", "\U000e0100",
                              "\u0301", "\u200d", "한\n글", "\u3164" * 80 + "가", "고" * 40):
                    with self.subTest(org=len(keys) > 1, value=value):
                        act(p, *keys, delay=20)
                        self.assertTrue(p.accepts_text())
                        # Fixed literal inputs only. Interactive reviews exclude control characters.
                        event = QInputMethodEvent("", [])
                        event.setCommitString(value)
                        QGuiApplication.sendEvent(p.editor, event)
                        wait(35)
                        self.assertEqual(QGuiApplication.focusObject().property("text"), value)
                        self.assertFalse(p.editor.property("allowed"))
                        act(p, "F5", {"click": [894, 450]}, delay=24)
                        report = p.sample()[0]
                        self.assertEqual(report["output"], original)
                        self.assertTrue(all(f == original for f in report["frames"]))
            act(p, "F3", {"text": "라온"}, "TAB", {"text": "葛\U000e0100"}, "F5")
            self.assertNotEqual(self.assert_card(p, ("라온", "葛\U000e0100")), original)

    def test_painted_name_and_office_clear_each_other_and_the_drawing(self):
        for name, org in (("كريم", "Évi"), ("Atelier de Lune", "실바람 연구실"), SPEAKER):
            with self.subTest(name=name), session(APP, SMALL, observe=False) as p:
                act(p, "F3", {"text": name}, "TAB", {"text": org}, "F5")
                sent = self.assert_card(p, (name, org))
                top, base = [probe(p.output, text, ms=45, expected=sent) for text in (name, org)]
                for result in (top, base):
                    self.assertGreater(result["pixels"], 0)
                    self.assertTrue(result["sameGeometry"])
                    self.assertFalse(result["label"]["truncated"])
                    self.assertGreater(result["bounds"][0], 0)
                    self.assertLess(result["bounds"][2], 516)
                self.assertGreater(top["bounds"][1], 112)
                self.assertGreater(base["bounds"][1] - top["bounds"][3], 15)
                if org == SPEAKER[1]:
                    # A plausible transcription with one fewer 사 must change the painted slide.
                    missing = probe(p.output, org, ms=45, substitute="낮은담 건축사무소")
                    self.assertGreater(missing["pixels"], 0)

    def test_releasing_an_old_click_after_a_new_choice(self):
        # A newer choice supersedes a press on a different row and an old send.
        # It is unrelated to whether the audience should be blacked out.
        with session(APP, SMALL) as p:
            original = self.assert_card(p, OPENING)
            for point, choose in (([752, 622], "CTRL+3"), ([943, 446], "CTRL+4"),
                                  ([449, 28], "CTRL+3")):
                dispatch(p, {"press": point}, 50)
                act(p, choose)
                dispatch(p, {"release": point}, 45)
                self.assertEqual(p.editor.property("pick"), int(choose[-1]) - 1)
                self.assertEqual(p.sample()[0]["output"], solid_black() if point[1] == 28 else original)
            wait(540)
            dispatch(p, {"press": [449, 28]}, 45)
            act(p, "CTRL+4")
            dispatch(p, {"release": [449, 28]}, 45)
            self.assertEqual(self.assert_card(p, OPENING), original)
            act(p, "F5")
            self.assert_card(p, REMOTE)

    def test_reveal_and_take_in_one_turn(self):
        for size in (SMALL, LARGE):
            with self.subTest(size=size), session(APP, size) as p:
                old = self.assert_card(p, OPENING)
                act(p, "F8", delay=550)
                self.assertEqual(p.sample()[0]["output"], solid_black())
                p._key("F8")
                p._key("F5")
                wait(170)
                new = self.assert_card(p, SPEAKER)
                self.assertEqual(p.sample()[0]["frames"], [old, new])

    def test_clicks_in_both_desktops(self):
        with session(APP, SMALL, observe=False) as p:
            old = self.assert_card(p, OPENING)
            act(p, "F2", {"text": CORRECTION[0]}, "TAB", {"text": CORRECTION[1]}, "F5")
            fixed = self.assert_card(p, CORRECTION)
            act(p, "CTRL+4", "F5")
            remote = self.assert_card(p, REMOTE)
        black = solid_black()
        with tempfile.TemporaryDirectory(dir=".local") as tmp:
            series = []
            for size, mask, edit, send, row in (
                    (SMALL, [450, 27], [436, 368], [902, 445], [750, 639]),
                    (LARGE, [540, 31], [526, 442], [1111, 534], [931, 734])):
                actions = [{"click": row}, {"click": mask}, {"click": edit},
                           {"text": CORRECTION[0]}, {"key": "TAB"}, {"text": CORRECTION[1]},
                           {"wait": 520}, {"click": mask}, {"click": send}, {"wait": 520},
                           {"click": send}]
                for x11 in (False, True):
                    dest = Path(tmp) / str(len(series))
                    record(APP, dest, size, actions, x11=x11, delay=150)
                    logs = [json.loads(s) for s in (dest / "steps.jsonl").read_text().splitlines()]
                    cards = [r["output"] for r in logs]
                    self.assertEqual(cards, [old, old, black, black, black, black, black, black,
                                             old, fixed, fixed, remote])
                    self.assertEqual(len(set(cards)), 4)
                    self.assertEqual([f for r in logs for f in r["frames"]],
                                     [black, old, fixed, remote])
                    self.assertTrue(all(r["focus"] and r["size"] == size for r in logs))
                    series.append(cards)
            self.assertTrue(all(seq == series[0] for seq in series))
