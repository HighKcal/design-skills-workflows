"""Use the public facts as two separate coordinate problems. No production HTML."""
import json
from collections import Counter
from itertools import combinations, product
from pathlib import Path
import unittest

import schedule
from rule import JOBS, PAIRS, TURNS, WIDTHS

HERE = Path(__file__).resolve().parent
facts = {k: json.loads((HERE/k/"facts.json").read_text(encoding="utf-8")) for k in "xy"}


class Patterns(unittest.TestCase):
    def setUp(self):
        x = facts["x"]
        self.rows = {(name, length): (code, *counts) for name,length,code,*counts in x["결과"]}
        self.assertEqual(len(self.rows), 12)
        self.row = lambda name,n: [x["자리_기호"][k] for k in self.rows[name,n][0]]

    def test_repeated_and_shortened(self):
        for name in ("물수제비","물장구","윤슬","여울"):
            pattern = self.row(name,50)
            for size,n in ((50,4),(70,6),(90,8)):
                slots = self.row(name,size)
                self.assertEqual(slots, (pattern+pattern)[:n])
                c = Counter(f[0] for f in slots)
                t = Counter(f[2] for f in slots)
                self.assertEqual(self.rows[name,size][1:], (c["청록"],c["주홍"],t[10],t[20]))

    def test_equal_counts_cannot_identify(self):
        for size in (50,70,90):
            a = self.row("물수제비",size)
            b = self.row("물장구",size)
            self.assertEqual(self.rows["물수제비",size][1:], self.rows["물장구",size][1:])
            for first, second in zip(a,b,strict=True):
                self.assertEqual(first[::2],second[::2])
                self.assertNotEqual(first[1],second[1])

    def test_use(self):
        self.assertEqual(self.rows["물수제비",70], ("ABCDAB",3,3,3,3))
        self.assertEqual(self.rows["물수제비",90], ("ABCDABCD",4,4,4,4))
        self.assertEqual(self.rows["여울",70], ("FHEHFH",4,2,2,4))
        self.assertEqual(self.row("여울",70)[::5], [["주홍","오른쪽",10], ["청록","오른쪽",20]])


class Leaves(unittest.TestCase):
    def setUp(self):
        y = facts["y"]
        self.rows = {(r["sleeve"], r["edge"]): r for r in y["outcomes"]}
        self.assertEqual(len(self.rows), 8)

    def test_absolute_positions(self):
        y = facts["y"]
        width, height = y["finished_wh"]
        self.assertEqual((width,height), (200,140))
        for sleeve in y["sleeves"]:
            for edge in ("left","right"):
                r = self.rows[sleeve["id"],edge]
                # Place the traced leaf unchanged, then put the reflected leaf on the other side.
                offset = 0 if edge == "right" else 100
                self.assertEqual(r["leaf_1_side"], "right" if offset else "left")
                x, vertical = sleeve["knot_xy"]
                self.assertEqual(r["from_hinge"], vertical)
                for key,x in [("knot_gap",x),("mid_band_gap",sleeve["band_x"][2])]:
                    first = offset+x
                    second = width-first
                    self.assertEqual(abs(second-first),r[key])
                    self.assertLess(min(first,second), 100)
                    self.assertGreater(max(first,second), 100)

    def test_partial_identifiers_collide(self):
        rows = list(self.rows.values())
        keys = ("from_hinge","knot_gap","mid_band_gap")
        for subset in combinations(keys,2):
            repeats = Counter(tuple(r[k] for k in subset) for r in rows)
            self.assertEqual(sorted(repeats.values()), [2]*4)
        self.assertEqual(len({tuple(r[k] for k in keys) for r in rows}),8)

    def test_current_handoff(self):
        for sleeve,edge,which,y,k,b in [
            ("F18","right","left",108,66,52), ("F18","left","right",108,134,148),
            ("F27","right","left",32,134,148), ("F27","left","right",32,66,52)
        ]:
            self.assertEqual(self.rows[sleeve,edge], dict(sleeve=sleeve, edge=edge,
                             leaf_1_side=which, from_hinge=y, knot_gap=k, mid_band_gap=b))


class Exposure(unittest.TestCase):
    def test_blind_stages(self):
        scripts = json.loads((HERE/"questions.json").read_text(encoding="utf-8"))
        for role, expected in [("flow","look use use use receive first"),
                               ("handoff","look use receive")]:
            for task in scripts.values():
                self.assertEqual([s[0] for s in task[role]], expected.split())
                self.assertTrue(all(s[1].strip() and len(s[1].splitlines()) == 1 for s in task[role]))
                instructions = json.dumps([task[role],task["note"]], ensure_ascii=False)
                for key in ("물수제비","여울","물장구","윤슬","F18","F27","108 mm","70cm"):
                    self.assertNotIn(key, instructions)

    def test_extra_turn_reverses_each_start(self):
        schedule.verify()
        starts = [a for k,a in schedule.assignments().items() if k.startswith("u") and int(k[1:])%2]
        for p,w,job in product(PAIRS,WIDTHS,JOBS):
            rows = [r for r in starts if r["pair"] == p and r["width"] == w and r["role"] == job]
            self.assertEqual([r["turn"] for r in rows], list(TURNS))
            self.assertEqual(sorted(r["side"] for r in rows), ["A","B"])


if __name__ == "__main__":
    unittest.main()
