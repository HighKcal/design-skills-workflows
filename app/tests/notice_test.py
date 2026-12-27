"""Identical Flutter screen, AT-SPI snapshot and semantic live flag, different announcements."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research.flutter.desktop import preview
from research.flutter.run import run
from research.xdisplay import prepare

FIXTURE = Path("tests/fixtures/flutter/notice")
SOURCE = FIXTURE / "main.dart"
ACTIONS = json.loads((FIXTURE / "actions.json").read_text())
FULL = {"manual", "last", "live", "focus"}
TEXT = {ev["shot"]: "짐 한 개" if ev["shot"] in FULL else "빈 가방"
        for ev in ACTIONS if "shot" in ev}


def press_only(actions):
    # Mouse out is immaterial for touch. Pump the same intervals in the test shell.
    return [{"tap": ev["click"]} if "click" in ev else
            {"pump": ev["wait"]} if "wait" in ev else ev
            for ev in actions if "move" not in ev]


def reordered():
    # Reverse the first two pairs. The first and second pair each end at zero.
    first = ACTIONS.index({"shot": "empty"}) + 1
    second = ACTIONS.index({"shot": "back"}) + 1
    last = ACTIONS.index({"shot": "again"}) + 1
    return ACTIONS[:first] + ACTIONS[second:last] + ACTIONS[first:second] + ACTIONS[last:]


def read(folder, key):
    return json.loads((folder / (key + ".json")).read_text())


class NoticeTest(unittest.TestCase):
    def test_require_private_session(self):
        with TemporaryDirectory(dir=".local") as tmp:
            work = Path(tmp)
            with self.assertRaisesRegex(ValueError, "GTK session"):
                prepare(work, work / "result", 360, 720, ACTIONS, 60, events=True)
            for options in ({}, dict(build=work / "bundle")):
                with self.assertRaisesRegex(ValueError, "require --exercise"):
                    preview(SOURCE, events=True, **options)
            self.assertEqual(list(work.iterdir()), [])

    def test_shell_flag(self):
        with TemporaryDirectory(dir=".local") as tmp:
            dest = Path(tmp) / "widget"
            run(SOURCE, dest, actions=press_only(ACTIONS), repeat=True)
            for key, status in TEXT.items():
                root = read(dest, key)
                live = [node for node in root["semantics"] if node["liveRegion"]]
                self.assertEqual([node["label"] for node in live], [status])
                self.assertFalse(live[0]["hidden"] or live[0]["invisible"])
                self.assertIn(status, [b.get("text") for b in root["boxes"]])

    def test_linux_delivery(self):
        with TemporaryDirectory(dir=".local") as tmp:
            work = Path(tmp).resolve()
            bundle = work / "bundle"
            preview(SOURCE, build=bundle)
            for index, actions in enumerate([ACTIONS, reordered()]):
                case = work / str(index)
                case.mkdir()
                dest = case / "shots"
                display = prepare(case, dest, 360, 720, actions, 60, gtk=True, events=True)
                display.exercise([bundle / "preview", "360", "720", display.title], [bundle])
                for key, status in TEXT.items():
                    labels = [n["name"] for n in read(dest, key) if n["name"]]
                    self.assertEqual(labels, ["supportsAnnounce = true", status,
                                              "화면 갱신", "화면 갱신과 직접 공지"], key)
                    events = read(dest, key + ".events")
                    notices = [e["text"] for e in events if e["kind"] == "object:announcement"]
                    self.assertEqual(notices, [status] if key in {"manual", "again"} else [], key)
                    self.assertFalse(any(e["kind"].endswith(":accessible-name") for e in events))
                    if key == "focus":
                        self.assertTrue(any(e["kind"].endswith(":focused") and e["detail"] for e in events))
                for first, second in [("empty", "back"), ("live", "manual"), ("back", "again"),
                                      ("live", "last")]:
                    for suffix in (".png", ".json"):
                        self.assertEqual((dest / (first + suffix)).read_bytes(),
                                         (dest / (second + suffix)).read_bytes(), (index, suffix))
