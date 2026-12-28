import importlib.util
import itertools
import json
from pathlib import Path
import unittest


module = Path(__file__).resolve().parents[1] / "research/at-use/count.py"
spec = importlib.util.spec_from_file_location("bead_counts", module)
counts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(counts)


def fixture():
    return [
        json.dumps({
            "engine": engine, "width": width, "from": start, "to": end,
            "after": after, "hold": hold, "follow": follow,
            "view": "end" if start == 10 else "middle",
            "reached": end, "firstLoss": None, "maxMove": 0,
        })
        for engine, width, (start, end), after, hold, follow in itertools.product(
            ["chromium", "firefox", "webkit"], [320, 390, 768, 1440],
            [(10, 17), (10, 1), (4, 15), (15, 4)], *[[False, True]] * 3
        )
    ]


class Trials(unittest.TestCase):
    def test_same_count_can_hide_a_missing_motion(self):
        lines = fixture()
        self.assertEqual(len(lines), 384)
        for corrupted in (lines[:-1], lines[1:] + [lines[1]]):
            with self.assertRaises(ValueError):
                counts.verify(corrupted)

    def test_miss_and_achieved_by_following_are_different(self):
        lines = fixture()
        for i, reached in enumerate((12, 17)):
            trial = json.loads(lines[i])
            trial.update(reached=reached, maxMove=32,
                         firstLoss={"at": 12, "move": 32, "scroll": 0, "under": "summary"})
            lines[i] = json.dumps(trial)
        total, finished, lost, other = counts.verify(lines)
        for follow in (True, False):
            key = (False, False, follow)
            self.assertEqual(total[key], 48)
            self.assertEqual(finished[key], 48 if follow else 47)
            self.assertEqual(lost[key], 1)
            self.assertEqual(other[key], 1)
        trial["reached"] = 12
        lines[1] = json.dumps(trial)
        with self.assertRaises(ValueError):
            counts.verify(lines)

    def test_unexplained_short_trace_and_wrong_start(self):
        lines = fixture()
        for delta in ({"reached": 14}, {"view": "middle"}, {"reached": 19}, {"hold": 0}):
            changed = json.dumps({**json.loads(lines[0]), **delta})
            with self.assertRaises(ValueError):
                counts.verify([changed] + lines[1:])
