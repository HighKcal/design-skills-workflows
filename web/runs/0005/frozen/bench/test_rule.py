"""Run under web/ with python3 -B bench/test_rule.py before taking a snapshot."""
import itertools
import unittest
from collections import Counter
from copy import deepcopy
from fractions import Fraction as F
from math import prod

from rule import (PAIRS, WIDTHS, SIDES, PANELS, TECH, JOBS, TURNS, CELLS,
                  validate, compare, supports, assess)


def record():
    pair = {
        "checks": {s: dict.fromkeys(TECH, True) for s in SIDES},
        "notes": {s: dict.fromkeys(JOBS, True) for s in SIDES}
    }
    for w in WIDTHS:
        cell = {p: {t: {"AB": "first", "BA": "second"} for t in TURNS} for p in PANELS}
        for role in JOBS:
            cell[role] = {s: {t: [True, True] for t in TURNS} for s in SIDES}
        pair[w] = cell
    return {p: deepcopy(pair) for p in PAIRS}


def signs(d, values, panel="craft"):
    for (p,w), value in zip(CELLS, values.replace(" ", ""), strict=True):
        a,b = {"+": ("first", "second"), "-": ("second", "first"),
               "0": ("second", "second"), "=": ("tie","tie")}[value]
        d[p][w][panel] = {t: {"AB": a, "BA": b} for t in TURNS}


class Rules(unittest.TestCase):
    def setUp(self):
        self.d = record()

    def result(self, side="A"):
        return assess(self.d, side)

    def test_all_succeed_visual_gain(self):
        self.assertEqual(self.result()["verdict"], "adopt")
        self.assertEqual(self.result("B")["verdict"], "keep")

    def test_second_preference_and_ties(self):
        for choice in ("first", "second", "tie", "weak", "unknown"):
            self.assertEqual(compare(dict.fromkeys(("AB","BA"), choice)),
                             "both-" + choice if choice in ("first","second") else choice)
        for a,b,out in (("first","second","A"),("second","first","B"),("weak","first","concern"),
                        ("first","tie","partial"),("weak","unknown","unknown")):
            self.assertEqual(compare({"AB": a, "BA": b}), out)

    def test_scope(self):
        for values, result in (
            ("00 00 00 00", "hold"), ("== == == ==", "hold"),
            ("+0 +0 0+ 00", "hold"), ("+0 0+ +0 0+", "hold"),
            ("++ ++ 00 00", "hold"), ("+0 +0 +0 +0", "hold"),
            ("++ 00 ++ 00", "hold"), ("++ ++ +- +-", "hold"),
            ("++ ++ ++ +-", "adopt"), ("++ +0 0+ 00", "hold"), ("+0 +0 0+ 0+", "adopt"),
            ("-+ 0+ ++ ++", "hold"), ("-- -- -- -+", "keep")
        ):
            signs(self.d, values)
            self.assertEqual(self.result()["verdict"], result, values)

    def test_unseen_and_both_weak(self):
        votes = self.d["x2"]["390"]["craft"]["one"]
        for state in ("weak", "unknown"):
            votes.update(AB=state, BA=state)
            self.assertEqual(self.result()["verdict"], "hold")

    def test_no_missing_slot_or_role_can_pass(self):
        cell = self.d["y1"]["390"]
        for row, k in ((self.d,"y2"), (cell,"appeal"),(cell["craft"]["two"],"BA"),
                       (cell["flow"]["B"],"two"), (self.d["x2"]["notes"]["B"],"flow")):
            value = row.pop(k)
            self.assertRaises(ValueError, validate, self.d)
            row[k] = value
        row = cell["handoff"]["A"]
        for step in ([True], [True,True,False], [1,1], ["no",True], "yes"):
            row["one"] = step
            self.assertRaises(ValueError, validate, self.d)

    def test_no_technical_trade(self):
        for check in TECH:
            for a,b,expected in ((False,True,"keep"), (False,False,"hold"), (True,False,"adopt"),
                                 (None,True,"hold"), (True,None,"hold")):
                d = record()
                d["x1"]["checks"]["A"][check] = a
                d["x1"]["checks"]["B"][check] = b
                self.assertEqual(assess(d, "A")["verdict"], expected)

    def test_independent_file_reader(self):
        self.d["y2"]["notes"]["A"]["handoff"] = False
        self.assertEqual(self.result()["verdict"], "hold")

    def test_both_answers_must_come_from_same_visit(self):
        x = self.d["x1"]["390"]["flow"]["A"]
        x["one"] = [True,False]
        x["two"] = [False,True]
        r = self.result()
        self.assertEqual(r["live"]["A"]["flow"][0], [1,1,0,0])
        self.assertEqual(r["verdict"], "hold")
        # Across two builds the two separate counts were both 3/4.

    def test_missing_is_not_a_miss(self):
        self.d["x1"]["390"]["handoff"]["B"]["one"][0] = None
        self.assertIn("handoff/missing", self.result()["doubts"])

    def test_repeated_miss_and_spread(self):
        self.d["y2"]["1440"]["flow"]["A"]["one"][0] = False
        self.assertEqual(self.result()["verdict"], "adopt")
        for width, reason in (("1440","y/flow/1440"), ("390","y/flow/gap")):
            d = deepcopy(self.d)
            d["y1"][width]["flow"]["A"]["two"][1] = False
            self.assertIn(reason, assess(d, "A")["doubts"])


    def test_ordered_majority(self):
        cell = self.d["x1"]["390"]["craft"]
        for votes in itertools.product(("first","second","tie","weak","unknown"), repeat=4):
            picked = []
            for choice,(turn,order) in zip(votes, itertools.product(TURNS, ("AB","BA")), strict=True):
                cell[turn][order] = choice
                if choice in ("first","second"):
                    picked.append(order[choice == "second"])
            winners = [s for s in SIDES if picked.count(s) >= 3]
            code = self.result()["visual"]["craft"]["cells"][0]
            if "unknown" in votes:
                self.assertEqual(code, "unknown")
            else:
                self.assertEqual([code] if code in SIDES else [], winners)

    def test_unseen_trumps_three_concordant_votes(self):
        for values, after in (("-0 -0 0- 0-", "hold"), ("+- 0- -- --", "keep")):
            signs(self.d, values)
            self.d["x1"]["390"]["craft"]["one"]["AB"] = "unknown"
            result = self.result()
            self.assertEqual(result["visual"]["craft"]["cells"][0], "unknown")
            self.assertEqual(result["verdict"], after, values)

    def test_regression_in_initial_views(self):
        for values in ("-=-= -=-=", "---- -+-=", "--== ====", "-=== ==-="):
            signs(self.d, values, "appeal")
            self.assertNotEqual(self.result()["verdict"], "adopt")

    def test_doubt_across_two_builds(self):
        for p in PAIRS[:2]:
            self.d[p]["390"]["appeal"]["one"]["AB"] = "weak"
        self.assertIn("appeal/weak", self.result()["doubts"])

    def test_regression_spread_across_activities(self):
        for p in PAIRS:
            role = "flow" if p.endswith("1") else "handoff"
            self.d[p]["390"][role]["A"]["two"] = [True,False]
        self.assertIn("section/390/whole", self.result()["doubts"])
        for p in PAIRS:
            role = "flow" if p.endswith("2") else "handoff"
            self.d[p]["1440"][role]["A"]["one"] = [True,False]
            self.d[p]["1440"][role]["B"]["one"] = [False,True]
        self.assertIn("section/1440/second", self.result()["doubts"])


def enumerate_cases():
    # Each fresh vote chooses the same underlying site with probability p.
    # Tie fraction t is specified separately. These are invented distributions.
    grid = tuple(itertools.product((-1, 0, 1), repeat=8))
    wins = {r for r in grid if supports(r)}
    for r in grid:
        reverse = tuple(-v for v in r)
        assert not (r in wins and reverse in wins)
        for idx in ((1,0,3,2,5,4,7,6), (4,5,6,7,0,1,2,3), (2,3,0,1,6,7,4,5)):
            assert (tuple(r[i] for i in idx) in wins) == (r in wins)
        if r in wins:
            for i,n in enumerate(r):
                if n < 1:
                    assert r[:i]+(n+1,)+r[i+1:] in wins
    assert len(wins) == 95
    def chance(p, t=0, four=True):
        mass = lambda x: x**4 + 4*x**3*(1-x) if four else x**2
        a, b = mass((1-t)*p), mass((1-t)*(1-p))
        masses = {1:a, -1:b, 0:1-a-b}
        return sum(prod(masses[x] for x in r) for r in wins)
    # Independently enumerate ordinal votes rather than equally weighting the signs.
    seen = Counter()
    for votes in itertools.product((0,1), repeat=16):
        v = tuple(votes[i+1]-votes[i] for i in range(0,16,2))
        seen[int(v in wins)-int(tuple(-x for x in v) in wins)] += 1
    assert seen[-1] == seen[1] and F(seen[1], 65536) == chance(F(1,2), four=False)
    print("sign grids, one side", len(wins), "/", len(grid), "· two ordinal votes per cell", dict(seen))
    # Four independent binary votes per cell have 5 ways to win, 5 to lose and 6 to split.
    weighted = sum(prod(6 if item == 0 else 5 for item in r) for r in wins)
    assert F(weighted, 16**8) == chance(F(1,2))
    for p,t in ((F(1,2),0),(F(3,4),0),(F(3,4),F(1,4))):
        print("assumed p", p, "tie", t, "two, four", f"{float(chance(p,t,False)):.4%}", f"{float(chance(p,t)):.4%}")


if __name__ == "__main__":
    enumerate_cases()
    unittest.main()
