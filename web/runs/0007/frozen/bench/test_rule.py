"""Artificial counterexamples, never a site score."""
from copy import deepcopy
import json
from pathlib import Path
import unittest

from facts import EXPECTED, check
from rule import GOALS, JOBS, NEEDS, PANELS, POSITIONS, decide
from schedule import PAIRS, PROMPTS, SIDES, verify


def record():
    sites = {p+s: dict.fromkeys(NEEDS, True) for p in PAIRS for s in SIDES}
    jobs = {}
    for k in JOBS:
        if k.startswith("v"):
            jobs[k] = {p: dict(word="동률", supported=True) for p in PANELS}
        else:
            jobs[k] = dict.fromkeys(GOALS if k.startswith("u") else PROMPTS, True)
    return {"jobs": jobs, "sites": sites}


def edge(data, pair, width, first, side, value=False):
    entry, = [data["jobs"][k] for k, r in JOBS.items()
              if k.startswith("s") and (r["pair"], r["width"], r["first"], r["side"])
              == (pair, width, first, side)]
    entry[first] = value


def advantage():
    data = record()
    for p, w, q in (("x1", 390, "copy"), ("y1", 1440, "change"), ("x2", 390, "copy"), ("x1", 390, "change"),
                    ("y1", 1440, "copy")):
        edge(data, p, w, q, "A")
    return data


def vote(data, where, how):
    for k, r in JOBS.items():
        if k.startswith("v") and where(r):
            w = POSITIONS[r["order"].index(how)] if how in SIDES else how
            data["jobs"][k]["first"] = dict(word=w, supported=True)


class Compare(unittest.TestCase):
    def test_blind_order(self):
        verify()
        for k in SIDES:
            self.assertEqual(decide(record(), k)["result"], "hold")
        self.assertEqual(decide(advantage(), "A")["result"], "keep")
        self.assertEqual(decide(advantage(), "B")["result"], "adopt")

    def test_one_task_even_with_all_wins(self):
        data = record()
        for k, r in JOBS.items():
            if k.startswith("s") and r["pair"][0] == "x" and r["side"] == "A":
                data["jobs"][k]["change"] = False
        self.assertEqual(decide(data, "B")["result"], "hold")

    def test_common_support_matters(self):
        data = advantage()
        edge(data, "y2", 390, "copy", "B")
        self.assertEqual(decide(data, "B")["result"], "hold")
        edge(data, "y2", 390, "copy", "A")
        self.assertEqual(decide(data, "B")["result"], "adopt")

    def test_no_missing_credit(self):
        data = advantage()
        edge(data, "x2", 390, "copy", "A", None)
        out = decide(data, "B")
        self.assertEqual((out["result"], len(out["wins"]["B"])), ("hold", 4))
        with self.assertRaises(ValueError):
            data["jobs"].pop("s01")
            decide(data, "A")

    def test_usability_floor(self):
        data = advantage()
        for key in ("u01", "u02"):
            data["jobs"][key]["finish"] = False
        self.assertEqual(decide(data, "B")["result"], "adopt")
        key = next(k for k, r in JOBS.items() if k.startswith("u") and k > "u02" and r["side"] == "B")
        data["jobs"][key]["finish"] = False
        self.assertIn("solo", decide(data, "B")["reasons"])

    def test_missing_is_not_false(self):
        data = advantage()
        data["sites"]["y2B"]["file"] = None
        self.assertEqual(decide(data, "B")["result"], "hold")
        data["sites"]["y2B"]["file"] = False
        self.assertEqual(decide(data, "B")["result"], "keep")
        data["sites"]["y2A"]["file"] = False
        self.assertEqual(decide(data, "B")["result"], "hold")
        with self.assertRaises(ValueError):
            data["sites"]["y2A"]["file"] = 0
            decide(data, "B")

    def test_position_reversal_and_preference(self):
        data = advantage()
        vote(data, lambda r: True, "왼쪽")
        out = decide(data, "B")
        self.assertEqual(out["visual"]["first"]["wins"], {"A": [], "B": []})
        self.assertTrue(out["visual"]["first"]["position"])
        self.assertIn("first", out["reasons"])
        vote(data, lambda r: True, "B")
        out = decide(data, "B")
        self.assertEqual(len(out["visual"]["first"]["wins"]["B"]), 8)
        self.assertEqual(out["result"], "adopt")

    def test_cross_width_loss(self):
        data = advantage()
        vote(data, lambda r: r["width"] == 390, "A")
        vote(data, lambda r: r["width"] == 1440, "B")
        self.assertEqual(decide(data, "B")["result"], "hold")

    def test_weak_or_unsupported(self):
        for choice in ("둘다미흡", "보류"):
            data = advantage()
            vote(data, lambda r: r["pair"] == "x1", choice)
            self.assertEqual(decide(data, "B")["result"], "hold")
        data = advantage()
        for k in ("v01", "v02"):
            data["jobs"][k]["commit"]["supported"] = False
        self.assertEqual(decide(data, "B")["result"], "hold")

    def test_both_questions_both_widths(self):
        both = [("x1", 390, "copy"), ("y1", 1440, "change"), ("x2", 390, "copy")]
        for i in (1, 2):
            data = record()
            for row in map(list, both):
                row[i] = both[0][i]
                edge(data, *row, "A")
            self.assertEqual(decide(data, "B")["result"], "hold")

    def test_disjoint_order_advantage(self):
        data = record()
        for k in ("s02", "s06", "s20", "s24"):
            self.assertEqual(JOBS[k]["side"], "B")
            data["jobs"][k]["copy"] = False
        self.assertEqual(decide(data, "A")["result"], "hold")

    def test_one_round_ties_hide_no_losses(self):
        data = advantage()
        for i in range(1, 17):
            k = f"v{i:02}"
            data["jobs"][k]["first"]["word"] = POSITIONS[JOBS[k]["order"].index("A")]
        self.assertEqual(decide(data, "B")["result"], "hold")

    def test_pooled_reversal(self):
        data = advantage()
        for key in ("u01", "u03"):
            data["jobs"][key]["finish"] = False
        self.assertIn("solo", decide(data, "B")["reasons"])

    def test_incomplete_even_in_reverse(self):
        data = advantage()
        data["jobs"]["u01"]["finish"] = None
        self.assertEqual(decide(data, "A")["result"], "hold")

    def test_raw_position_distinct_from_supported_votes(self):
        data = advantage()
        for i in range(1, 17, 2):
            data["jobs"][f"v{i:02}"]["first"] = dict(word="왼쪽", supported=False)
        out = decide(data, "B")
        self.assertTrue(out["visual"]["first"]["raw_position"])
        self.assertFalse(out["visual"]["first"]["position"])
        self.assertEqual(out["result"], "adopt")

    def test_replicate_across_tasks(self):
        data = advantage()
        edge(data, "y1", 1440, "copy", "A", True)
        self.assertEqual(decide(data, "B")["result"], "hold")

    def test_keep_distinct_assignments(self):
        check(EXPECTED)
        bad = deepcopy(EXPECTED)
        values = bad["y"]["values"]
        values["S3"], values["G3"] = values["G3"], values["S3"]
        with self.assertRaises(AssertionError):
            check(bad)

    def test_tasks(self):
        scenarios = json.loads(Path(__file__).with_name("tasks.json").read_text())
        for k, info in scenarios.items():
            values = EXPECTED[k]["values"]
            a, b = info["handoff"]
            self.assertEqual(len({a, b, EXPECTED[k]["initial"]}), 3)
            self.assertEqual(info["route"][0], ["open", EXPECTED[k]["initial"]])
            keys = [v[1] for v in info["route"] if v[0] == "choose"]
            self.assertEqual(set(keys), set(values))
            same = lambda obj: obj["price_krw"] if k == "x" else obj["A"]["headsets"]
            self.assertEqual(same(values[a]), same(values[b]))


if __name__ == "__main__":
    unittest.main()
