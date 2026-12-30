"""Rehearse with artificial records. No real votes or file contents."""
import json
import tempfile
from hashlib import sha256
from pathlib import Path
import unittest
from unittest.mock import patch

import finished

from ledger import jobs, entry, parse, outcomes, HEADER, classify
from finished import pictures


def dummy():
    rows = [HEADER]
    examples = {
        "t": ("YYYYYYY", []),
        "u": ("YYYY", ["first", "select", "resume", "copy", "finish"]),
        "s": ("YN", ["my first answer", "my second answer"]),
        "v": ("YN", ["a", "오른쪽", "b", "c", "동률", "d"]),
    }
    for key in jobs():
        code, words = examples[key[0]]
        rows.append(entry(key, code, "why", words))
    return "\n".join(rows) + "\n"


def text(records):
    return "\n".join(map(json.dumps, records))


class Table(unittest.TestCase):
    def test_read_chronological_grades(self):
        body = dummy()
        rows = parse(body)
        self.assertEqual(len(rows["jobs"]), 80)
        self.assertEqual(len(rows["sites"]), 8)
        for key, row in jobs().items():
            if key[0] == "s":
                self.assertEqual(rows["jobs"][key]["copy"], row["first"] == "copy")
            if key[0] == "v":
                first = rows["jobs"][key][row["first"]]
                self.assertEqual(first, {"word": "오른쪽", "supported": True})
        self.assertEqual(outcomes(body)["A"]["result"], "hold")

    def test_only_one_decision_field(self):
        sample = ["왼쪽", "동률", "오른쪽", "동률", "왼쪽", "동률"]
        row = jobs()["v01"]
        self.assertEqual(classify("v01", row, "YY", sample)[row["first"]]["word"], "동률")
        sample[1] = "오른쪽 상단에서"
        with self.assertRaises(ValueError):
            classify("v01", row, "YY", sample)
        self.assertIsNone(classify("v01", row, "?Y", sample)[row["first"]]["word"])

    def test_missing_or_duplicated_row(self):
        lines = dummy().splitlines()
        with self.assertRaises(ValueError):
            parse("\n".join(lines[:-1]))
        lines[-1] = lines[-2]
        with self.assertRaises(ValueError):
            parse("\n".join(lines))

    def test_changed_assignment(self):
        body = dummy()
        with self.assertRaises(ValueError):
            parse(body.replace("s01\ty2 390", "s01\tx2 390"))

    def test_absent_observations(self):
        with self.assertRaises(ValueError):
            entry("s01", "YY", "why", [None, "yes"])
        with self.assertRaises(ValueError):
            entry("u01", "YYYY", "why", ["first", "select", "look", None, "finish"])
        with self.assertRaises(ValueError):
            entry("tx1A", "YYYYYY", "why", [])
        with self.assertRaises(ValueError):
            entry("tx1A", "YYYYYYY", "", [])

    def test_review_copy_and_frames_cannot_drift(self):
        area = finished.confirmed.local("work/seven")
        area.mkdir(exist_ok=True, parents=True)
        with tempfile.TemporaryDirectory(dir=area, prefix="packets-") as d:
            root = Path(d)
            base = root.relative_to(finished.ROOT).as_posix()
            job = jobs()["s01"]
            site = root / "s01/site"
            original = root / "pair" / job["side"] / "out" / job["pair"]
            for dest in (site, original):
                dest.mkdir(parents=True)
                for k in ("index.html", "style.css", "main.js"):
                    (dest / k).write_text("synthetic source")
            folder = root / "s01/visit-local"
            folder.mkdir()
            (root / "s01/plan.json").write_text("{}")
            (folder / "001.png").write_bytes(b"only checking signatures here")
            grade = {"plan": sha256(b"{}").hexdigest(),
                     "start": sha256((folder / "001.png").read_bytes()).hexdigest()}
            (root / "views.json").write_text(json.dumps({"s01": grade}))
            event = folder / "events.jsonl"
            event.write_text(text([{"name": "001.png", "stage": -1},
                                    {"stage": 0, "screen": "001.png", "answer": "a"},
                                    {"stage": 1, "screen": "001.png", "answer": "b"},
                                    {"complete": True}]))
            with patch.object(finished, "RUN", root):
                result = finished.inspect(base, "s01", take=True)
                self.assertTrue(result["same_start"])
                self.assertEqual(result["answers"], ["a", "b"])
                self.assertEqual(finished.inspect(base, "s01"), result)
                with self.assertRaises(FileExistsError):
                    finished.inspect(base, "s01", take=True)
                (folder / "001.png").write_bytes(b"changed")
                with self.assertRaisesRegex(ValueError, "frames changed"):
                    finished.inspect(base, "s01")
                event.write_text(event.read_text().replace('"a"', '"c"'))
                with self.assertRaisesRegex(ValueError, "content changed"):
                    finished.inspect(base, "s01")

    def test_stage_order_and_missing_screen(self):
        rows = [
            {"stage": -1, "name": "001.png"},
            {"stage": 0, "name": "002.png"},
            {"stage": 0, "screen": "002.png", "answer": "copy"},
            {"stage": 1, "screen": "002.png", "answer": "apply"},
            {"complete": True},
        ]
        self.assertEqual(pictures(text(rows), "s"), (["001.png", "002.png"], ["copy", "apply"]))
        for variant in [rows[:-1], rows[1:], rows[:1]+rows[2:], rows[:3]+rows[2:]]:
            with self.assertRaises(ValueError):
                pictures(text(variant), "s")
        with self.assertRaises(ValueError):
            pictures(text(rows), "u")


if __name__ == "__main__":
    unittest.main()
