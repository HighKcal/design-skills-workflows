"""Verify position reports independently of any live Qt recording."""
from itertools import product
import unittest

from research.qt_revisit import summarize, validate


def rows(codes):
    result = []
    for i, (side, opposite) in enumerate([("BA", False), ("AB", True),
                                         ("BA", True), ("AB", False)]):
        for order in (side, side[::-1]):
            code = codes[len(result)]
            result.append(dict(name=f"{i}-{order}", group=i, order=order,
                               replay=order[::-1] if opposite else order,
                               conditions="condition", panes="both",
                               kind={"=": "tie", "?": "unknown"}.get(code, "one")))
    return result


class RevisitTests(unittest.TestCase):
    def test_opposite_positions_and_repeated_conditions(self):
        for target in ("order", "replay"):
            for i, position in enumerate(("앞", "뒤")):
                actual = rows("A" * 8)
                codes = "".join(r[target][i] for r in actual)
                summary = summarize(actual, codes)
                label = "재제시" if target == "replay" else "최초"
                self.assertEqual(summary["patterns"], [f"{label} {position} 위치와 일치"] * 2)
                self.assertEqual(summary["repeated"], [True] * 4)
        for choices in product("AB=?", repeat=4):
            codes = "".join(choices) * 2
            answer = summarize(rows(codes), codes)
            self.assertEqual(answer["trials"], ["".join(codes[i] for i in seq)
                                               for seq in ((1, 2, 3, 0), (6, 5, 4, 7))])
            self.assertEqual(answer["repeated"], [a != "?" and a == b
                                                   for a, b in zip(*answer["trials"])])

    def test_changed_panes_and_unassigned_orders(self):
        for key in ("group", "name", "conditions", "panes", "order", "replay", "kind"):
            actual = rows("B" * 8)
            actual[0][key] = actual[1]["name"] if key == "name" else "wrong"
            with self.subTest(key=key), self.assertRaises(ValueError):
                summarize(actual, "B" * 8)
        actual = rows("A" * 8)
        actual[0], actual[6] = actual[6], actual[0]
        with self.assertRaises(ValueError):
            summarize(actual, "A" * 8)
        with self.assertRaises(ValueError):
            summarize(rows("=??=AABA"), "B" * 8)
        for kind in ("tie", "one"):
            with self.assertRaises(ValueError):
                validate(kind, "무응답", [{"controls": 3}, {}])
        validate("unknown", "입력할 곳을 찾지 못함", [{"controls": 3}, {}])
