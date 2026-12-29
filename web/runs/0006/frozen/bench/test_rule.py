"""Synthetic records for the frozen decision. No sites or model preferences."""
from itertools import product
import unittest

from facts import verify as facts
from schedule import CELLS, PAIRS, SIDES, verify
from rule import assess, CHECKS, LABELS, ROWS, supports


def make(candidate="A"):
    records = {}
    for k, r in ROWS.items():
        if k.startswith("n"):
            records[k] = True
        elif k.startswith("u"):
            records[k] = [True, True]
        else:
            choice = "동률" if r["panel"] == "start" else LABELS[r["order"].index(candidate)]
            records[k] = [choice, "ok"]
    checks = {p: {s: dict.fromkeys(CHECKS, True) for s in SIDES} for p in PAIRS}
    return records, checks


def fill(records, panel, patterns, missing="ok"):
    """Per cell, give both sides in one turn before repeating the order."""
    for key, row in ROWS.items():
        if row.get("panel") != panel:
            continue
        i = CELLS.index((row["pair"], row["width"]))
        j = 2 * (row["turn"] == "two") + (row["order"] == "BA")
        label = patterns[i][j]
        if label in SIDES:
            choice = LABELS[row["order"].index(label)]
        else:
            choice = {"L": "왼쪽", "R": "오른쪽", "-": "동률", "?": "보류", "w": "둘다미흡"}[label]
        records[key] = [choice, missing if label in "-?" else "ok"]


class Design(unittest.TestCase):
    def setUp(self):
        self.r, self.c = make()

    def verdict(self, side="A"):
        return assess(self.r, self.c, side)["verdict"]

    def test_material(self):
        verify()
        facts()

    def test_symmetric(self):
        for side in SIDES:
            self.r, self.c = make(side)
            self.assertEqual(self.verdict(side), "adopt")
            self.assertEqual(self.verdict("B" if side == "A" else "A"), "keep")
        for signs in product((-1, 0, 1), repeat=8):
            self.assertFalse(supports(signs) and supports(-x for x in signs))

    def test_order(self):
        fill(self.r, "start", ["LLLL"]*8)
        self.assertEqual(self.verdict(), "hold")
        self.r, self.c = make()
        fill(self.r, "use", ["LLLA", "LLLL"]*2 + ["LLLL", "LLLA"]*2)
        self.assertEqual(self.verdict(), "hold")
        # In four cells A wins 3:1. The other four favour the left in every row.
        for key, row in ROWS.items():
            if row.get("panel") == "use":
                selected = (row["pair"][0] == "x") == (row["width"] == "390")
                right = selected and row["turn"] == "one" and row["order"] == "BA"
                self.r[key] = ["오른쪽" if right else "왼쪽", "ok"]
        panel = assess(self.r, self.c, "A")["visual"]["use"]
        self.assertEqual(panel["positions"], {"왼쪽": 28, "오른쪽": 4})
        self.assertIn("position", panel["problems"])
        self.assertEqual(self.verdict(), "hold")

    def test_bad_evidence(self):
        for code in ("short", "wrong", "unknown", "ok"):
            fill(self.r, "start", ["????"]*8, code)
            self.assertEqual(self.verdict(), "hold")
        self.r, self.c = make()
        fill(self.r, "use", ["AAAA", "----"]*2 + ["----", "AAAA"]*2, "short")
        self.assertEqual(self.verdict(), "hold")
        self.r, self.c = make()
        self.r["v01"][1] = "unknown"
        self.assertEqual(self.verdict(), "hold")

    def test_votes_can_contradict_cells(self):
        fill(self.r, "use", ["AAAB", "BB--"]*2 + ["BB--", "AAAB"]*2)
        panel = assess(self.r, self.c, "A")["visual"]["use"]
        self.assertEqual(panel["ballots"], {"A": 12, "B": 12, "동률": 8})
        self.assertEqual(panel["counts"]["A"], 4)
        self.assertEqual(self.verdict(), "hold")
        fill(self.r, "use", ["AAAA", "----"]*2 + ["----", "AAAA"]*2)
        self.assertEqual(self.verdict(), "adopt")

    def test_repeat(self):
        fill(self.r, "use", ["AA--", "AAAA", "AAAA", "AA--"] + ["AAAA"]*4)
        self.assertEqual(self.verdict(), "hold")
        self.r, self.c = make()
        fill(self.r, "start", ["BBBB", "----", "----", "BBBB"] + ["AAAA"]*4)
        self.assertEqual(self.verdict(), "hold")
        fill(self.r, "start", ["w--w"] + ["----"]*7)
        self.assertEqual(self.verdict(), "hold")

    def test_stages(self):
        two = [k for k, v in ROWS.items() if k.startswith("u") and v["side"] == "A"
               and v["pair"] == "x1" and v["width"] == "390"]
        self.r[two[0]] = [True, False]
        self.assertEqual(self.verdict(), "adopt")
        self.r[two[1]] = [False, True]
        self.assertEqual(self.verdict(), "hold")
        self.assertIn("uses/x/whole", assess(self.r, self.c, "A")["doubts"])

    def test_technical_and_file(self):
        self.c["y1"]["A"]["keys"] = False
        self.assertEqual(self.verdict(), "keep")
        self.c["y1"]["B"]["keys"] = False
        self.assertEqual(self.verdict(), "hold")
        self.r, self.c = make()
        self.c["x1"]["B"]["return"] = None
        self.assertEqual(self.verdict(), "hold")
        self.r, self.c = make()
        self.r["n01"] = False
        self.assertEqual(self.verdict(), "hold")

    def test_shape(self):
        self.r["n01"] = 1
        self.assertRaises(ValueError, self.verdict)
        del self.r["n01"]
        self.assertRaises(ValueError, self.verdict)


if __name__ == "__main__":
    unittest.main()
