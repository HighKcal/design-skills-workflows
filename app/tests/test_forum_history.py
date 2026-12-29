"""Tests for the post-0012 matched history experiment."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from lab import ROOT
from research.cases.forum_history import (
    CONTROL, CROSS, FIELDS, ROUTES, classify, conditions, destination, images, inherited,
    disposition, pairing, program, source_id, verified,
)
from research.cases.forum_play import SMALL, click, controls


def observations(plan, refs):
    return [dict(editor="desk", action=step["action"], output=refs[step["card"]],
                 focus=True, frames=[refs[step["card"]]]) for step in plan]


class HistoryPaths(unittest.TestCase):
    def setUp(self):
        src = ROOT / "runs/0012/after/out/01/Main.qml"
        self.src = src
        self.console = controls(src)
        self.keys = images(src)

    def plan(self, route, field="name", commands="keys"):
        return program(self.console, SMALL, commands, field, route)

    def test_whole_set_has_distinct_inputs_and_pixels(self):
        self.assertEqual(len({destination(ROOT, *args) for args in conditions()}), 256)
        for version in ("after", "before"):
            for number in ("01", "02"):
                src = ROOT / "runs/0012" / version / "out" / number / "Main.qml"
                console, keys = controls(src), images(src)
                self.assertEqual(len(set(keys.values())), 14)
                for backend, size, command, field, route in conditions():
                    plan = program(console, size, command, field, route)
                    log = observations(plan, keys)
                    verdict = classify(plan, log, keys, field, route)[0]
                    self.assertEqual(verdict, "control" if route in CONTROL else "retained")
                    if route not in CONTROL:
                        log = observations(inherited(plan, field, route), keys)
                        self.assertEqual(classify(plan, log, keys, field, route)[0], "inherited")

    def test_exact_operands(self):
        self.assertEqual([r["action"] for r in self.plan("redo-only")], [
            None, {"key": "CTRL+4"}, click(self.console.small.name),
            {"key": "CTRL+A"}, {"text": "서도윤"}, {"key": "F5"},
            {"key": "CTRL+2"}, click(self.console.small.name),
            {"key": "CTRL+A"}, {"text": "문가람"}, {"key": "CTRL+Z"},
            {"key": "CTRL+4"}, click(self.console.small.name), {"key": "CTRL+SHIFT+Z"},
            {"key": "F5"}, {"key": "CTRL+1"}, {"key": "F5"},
            {"key": "CTRL+4"}, {"key": "F5"}])
        m = self.console.small
        plan = self.plan("undo-via", "organization", "buttons")
        self.assertEqual([r["action"] for r in plan], [
            None, click(m.rows[1]), click(m.organization), {"key": "CTRL+A"},
            {"text": "골목문화연구소"}, click(m.rows[2]), click(m.rows[3]),
            click(m.organization), {"key": "CTRL+Z"}, click(m.take),
            click(m.rows[0]), click(m.take), click(m.rows[3]), click(m.take)])
        self.assertEqual([r["card"] for r in plan], ["1"] * 9 + ["4", "4", "1", "1", "4"])

    def test_non_live_record_separates_history_from_return_queue(self):
        for field in FIELDS:
            for suffix in ("", "-via"):
                live = self.plan("redo-only" + suffix, field)
                away = self.plan("redo-away" + suffix, field)
                self.assertEqual(live[:6], away[:6])
                self.assertEqual([s["action"] for s in away[6:8]],
                                 [{"key": "CTRL+1"}, {"key": "F5"}])
                self.assertEqual([s["action"] for s in live[6:]],
                                 [s["action"] for s in away[8:]])
                self.assertEqual((live[-7]["card"], away[-7]["card"]), (field + "2", "1"))
                self.assertEqual(live[-1]["card"], away[-1]["card"])
                self.assertEqual(away[-1]["card"], field + "2")

    def test_extra_time_and_unexpected_editor_change(self):
        before = self.plan("redo")
        pause = self.plan("redo-pause")
        self.assertEqual(pause[-9]["action"], {"wait": 240})
        self.assertEqual(pause[:-9] + pause[-8:], before)
        logs = [observations(plan, self.keys) for plan in (before, pause)]
        report = dict(inspect={}, totals={"retained": 2}, unequal={"pair": pairing(*logs)})
        self.assertIsNone(disposition(report))
        logs[0][-6]["editor"] = "different"
        report["unequal"]["pair"] = pairing(*logs)
        self.assertIn("editor", disposition(report))
        report["totals"]["inherited"] = 1
        self.assertIn("other value", disposition(report))
        report["inspect"]["pair"] = ["failed control"]
        self.assertIn("control", disposition(report))
        logs[0][-6]["focus"] = "false"
        with self.assertRaises(ValueError):
            classify(before, logs[0], self.keys, "name", "redo")

    def test_manifest_requires_complete_successful_recordings(self):
        with TemporaryDirectory(dir=ROOT / ".local") as directory:
            d = Path(directory)
            key = source_id(self.src)
            entries = [dict(path=str(destination(d, *args).relative_to(d)), status=0,
                            stderr="", source=key) for args in conditions()]

            def verify(rows):
                (d / "runs.jsonl").write_text("".join(json.dumps(r) + "\n" for r in rows))
                verified(self.src, d)

            verify(entries)
            for kwargs in (dict(status=1), dict(status=False), dict(source="wrong"),
                           dict(path=entries[1]["path"]), dict(path="other"), dict(stderr="warning")):
                with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                    verify([dict(entries[0], **kwargs), *entries[1:]])
            with self.assertRaises(ValueError):
                verify(entries[:-1])
            with self.assertRaises(ValueError):
                verify(entries + entries[:1])

    def test_identical_desk_at_the_key_differs_from_identical_outcome(self):
        for route in CROSS:
            plan = self.plan(route)
            direct = observations(inherited(plan, "name", route), self.keys)
            via = observations(self.plan(route + "-via"), self.keys)
            direct[-6]["editor"] = "different"
            self.assertEqual(pairing(direct, via), {
                "before": [], "after": ["editor"], "sent": ["output"], "recalled": ["output"]})
            via[-7]["editor"] = "wrong choice"
            self.assertEqual(pairing(direct, via)["before"], ["editor"])
            via[-6]["action"] = {"key": "ESC"}
            with self.assertRaises(ValueError):
                pairing(direct, via)

    def test_no_pass_for_one_correct_end_or_unobserved_intermediate(self):
        for field in FIELDS:
            for route in ROUTES:
                plan = self.plan(route, field)
                log = observations(plan, self.keys)
                log[-6]["frames"] = [None, log[-6]["output"]]
                self.assertEqual(classify(plan, log, self.keys, field, route)[0], "inspect")
                if route in CONTROL:
                    continue
                log = observations(inherited(plan, field, route), self.keys)
                log[-1] = observations(plan, self.keys)[-1]
                self.assertEqual(classify(plan, log, self.keys, field, route)[0], "inspect")
                log = observations(plan, self.keys)
                log[-6]["frames"].insert(0, self.keys[field + "3"])
                self.assertEqual(classify(plan, log, self.keys, field, route)[0], "inspect")

    def test_invalid_variants(self):
        with self.assertRaises(ValueError):
            self.plan("own-undo-via")
        with self.assertRaises(ValueError):
            self.plan("redo-only", "unknown")
        with self.assertRaises(ValueError):
            self.plan("redo-only", "name", "touch")
        with self.assertRaises(ValueError):
            inherited(self.plan("write3"), "name", "write3")
