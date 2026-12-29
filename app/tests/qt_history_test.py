"""Exercise equal values belonging to different people with real Qt input and two windows."""
import json
from pathlib import Path
import unittest

from PySide6.QtCore import qVersion
from PySide6.QtQuickControls2 import QQuickStyle

from research.qt_pair import session

APP = Path("tests/fixtures/DeskHistory.qml")
PEOPLE = ("Mina", "Owen", "Nora", "Leon", "Ella")
MODES = ("shared", "blank", "rebuild", "cached")
KEYS = {"undo": "CTRL+Z", "redo": "CTRL+SHIFT+Z", "all": "CTRL+A"}


class DeskTests(unittest.TestCase):
    def trace(self, mode, steps, watch=True):
        rows = []
        tokens = steps.split()
        with session(APP, [560, 294], observe=watch) as pair:
            self.assertEqual((qVersion(), QQuickStyle.name()), ("6.12.1", "Basic"))
            self.assertTrue(pair.editor.setProperty("mode", mode))
            owner = 0
            for i, token in enumerate(tokens):
                if token in PEOPLE:
                    owner = PEOPLE.index(token)
                    action = {"click": [72 + 104 * owner, 96]}
                else:
                    action = {"key": KEYS.get(token, token)}
                pair.act(action, 85)
                if not watch and i < len(tokens) - 1:
                    continue
                state = json.loads(pair.editor.snapshot())
                report = pair.sample()[0]
                self.assertEqual(state, json.loads(pair.editor.snapshot()))
                self.assertTrue(state["focus"] and report["focus"])
                self.assertEqual(state["owner"], owner)
                self.assertEqual(state["field"], state["values"][owner])
                self.assertEqual(state["displayed"], state["field"] or "Unassigned")
                self.assertEqual(state["person"], "Welcome, " + PEOPLE[owner])
                if watch:
                    self.assertLessEqual(set(report["frames"]), {report["output"]})
                rows.append(dict(state, editor=report["editor"], output=report["output"]))
        return rows

    def test_equal_field_different_history(self):
        for steps, flags, inherited, retained in (
            ("Mina 4 Owen undo", (True, False), "Desk 2", "Desk 24"),
            ("Mina 4 undo Nora redo", (False, True), "Desk 24", "Desk 2"),
        ):
            logs = [self.trace(mode, steps) for mode in MODES]
            for pane in ("editor", "output"):
                self.assertEqual(len({r[-2][pane] for r in logs}), 1)
            self.assertEqual(len({r[-1]["output"] for r in logs}), 2)
            for i, log in enumerate(logs):
                before = log[-2]
                self.assertEqual((before["undo"], before["redo"]), flags if not i else (False, False))
                self.assertEqual(log[-1]["field"], inherited if not i else retained)
                self.assertEqual(log[-1]["values"][0], retained)

    def test_new_input_and_first_undo(self):
        steps = "Mina 4 Owen 8 undo"
        for mode in MODES:
            log = self.trace(mode, steps + " redo")
            self.assertEqual(log[-3]["field"], "Desk 248")
            self.assertEqual(log[-2]["field"], "Desk 2" if mode == "shared" else "Desk 24")
            self.assertEqual(log[-1]["field"], "Desk 248")
            plain = self.trace(mode, steps, watch=False)[0]
            self.assertEqual(log[-2]["output"], plain["output"])
            self.assertEqual(log[-2]["values"], plain["values"])

    def test_empty_owner_and_return_to_self(self):
        for mode in MODES:
            with self.subTest(mode=mode):
                empty = self.trace(mode, "Mina all DELETE Ella undo")[-1]
                self.assertEqual(empty["field"], "Desk 2" if mode in ("shared", "blank") else "")
                self.assertEqual(empty["values"][0], "")
                other = self.trace(mode, "Mina 4 Leon undo Mina undo")[-1]
                self.assertEqual(other["values"][3], "Desk 18")
                self.assertEqual(other["field"], "Desk 2" if mode == "cached" else "Desk 24")
                back = self.trace(mode, "Mina 4 Mina undo Mina redo")
                self.assertEqual((back[-3]["field"], back[-1]["field"]), ("Desk 2", "Desk 24"))
