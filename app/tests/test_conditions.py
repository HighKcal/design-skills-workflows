"""Coherent environments and the limits of independent signs."""
from collections import Counter
from itertools import combinations, product
import json
import unittest

from research.conditions import evaluate
from research.priorities import unique
from research.repeat import assess


def record(row):
    return {"required": {"return": ["pass"] * 4}, "values": {"first": row}}


def example(a=(2, 3, 2, 1), b=(3, 2, 1, 2)):
    return {"plan": {"settings": ["small", "wide"], "required": ["return"],
                     "goals": {"first": "more"}},
            "cases": {"small": record(list(a)), "wide": record(list(b))}}


def sign(row):
    return "".join("A" if x > y else "B" if x < y else "="
                   for x, y in product(row[:2], row[2:]))


def expected(code):
    # Try dropping a work or one of the two matchings.
    for side in "AB":
        if all(side in pair and set(pair) <= {side, "="} for pair in combinations(code, 2)):
            return side
    return "-"


class Conditions(unittest.TestCase):
    def test_shared_setting(self):
        d = example()
        out = evaluate(d)
        self.assertEqual([r["differences"]["first"] for r in out["cases"].values()], ["=AAA", "AAA="])
        self.assertEqual((out["result"], out["if_all_pass"]["overall"]), ("A 우세 반복", ["A"]))
        flat = assess({"required": d["cases"]["small"]["required"], "differences": {"first": "?AA?"}})
        self.assertEqual(flat["if_all_pass"]["overall"], ["-", "A"])

    def test_all_rank_pairs(self):
        # Any four scores can be order-preservingly mapped to 0 through 3.
        ranks = {sign(row): row for row in product(range(4), repeat=4)}
        self.assertEqual(Counter(map(expected, ranks)), {"A": 5, "B": 5, "-": 41})
        self.assertNotIn("=AA=", ranks)
        for i, j in product(ranks, repeat=2):
            out = evaluate(example(ranks[i], ranks[j]))
            possible = sorted({expected(i), expected(j)})
            self.assertEqual(out["if_all_pass"], {"overall": possible, "by_goal": {"first": possible}})
            self.assertEqual(out["result"] == "판단 유보", len(possible) > 1)

    def test_same_order_in_both(self):
        d = example()
        d["plan"].update(goals={"first": "more", "moves": "less"}, orders=[["first", "moves"]])
        for case in d["cases"].values():
            case["values"]["moves"] = [1, 2, 0, 3]
        out = evaluate(d)
        self.assertEqual(out["if_all_pass"], {"overall": ["-", "A"],
                                                "by_goal": {"first": ["A"], "moves": ["-"]}})
        self.assertEqual([r["if_all_pass"]["examples"] for r in out["cases"].values()],
                         [{"-": "BAAA"}, {"A": "AAAA"}])
        d["plan"]["orders"][0].reverse()
        self.assertEqual(evaluate(d)["result"], "반복 조건 불성립")
        del d["plan"]["orders"]
        self.assertEqual(evaluate(d)["result"], "판단 유보")

    def test_pairs_need_not_be_scalar(self):
        d = example()
        d["plan"]["goals"]["first"] = "pairs"
        d["cases"]["small"]["values"]["first"] = "=AA="
        d["cases"]["wide"]["values"]["first"] = "?AAA"
        out = evaluate(d)
        self.assertEqual(out["cases"]["small"]["result"], "반복 조건 불성립")
        self.assertEqual(out["cases"]["wide"]["unresolved"], {"first": ["A1-B1"]})
        self.assertEqual(out["result"], "판단 유보")

    def test_checks_always_precede_preferences(self):
        d = example()
        d["cases"]["wide"]["required"]["return"][0] = "fail"
        self.assertEqual(evaluate(d)["result"], "필수조건 미충족")
        d["cases"]["small"]["required"]["return"][3] = "?"
        out = evaluate(d)
        self.assertEqual(out["result"], "미검증")
        self.assertEqual(out["cases"]["wide"]["failed"], {"return": ["A1"]})
        self.assertEqual(out["cases"]["small"]["missing"], {"return": ["B2"]})
        self.assertEqual(out["if_all_pass"]["overall"], ["A"])

    def test_gain_can_reward_degrading_the_first_encounter(self):
        end, start, worse = [5] * 4, [5] * 4, [1, 1, 5, 5]
        gain = [[e - s for e, s in zip(end, row)] for row in (start, worse)]
        self.assertEqual([sign(row) for row in gain], ["====", "AAAA"])
        self.assertEqual([sign(row) for row in (worse, end)], ["BBBB", "===="])

    def test_reject_incomplete_or_mixed(self):
        for field, values in {
            "settings": [[], ["small"], ["small", "small", "wide"], ["small", " wide"], "small"],
            "required": [[], [""], ["missing"], ["return", "return"]],
            "goals": [{}, {"": "pairs"}, {"first": "unknown"}, {"other": "more"}],
            "orders": [None, [[]], [["first"], ["first"]], [["other"]]],
            "skip": [True],
        }.items():
            for value in values:
                d = example()
                d["plan"][field] = value
                with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                    evaluate(d)
        for row in [[True, 2, 3, 4], [1, 2, 3, -1], [1., 2, 3, 4], [1, 2, None, 0], [1, 2, 3], "=AA?"]:
            d = example()
            d["cases"]["wide"]["values"]["first"] = row
            with self.subTest(row=row), self.assertRaises(ValueError):
                evaluate(d)
        for field, value in [("required", {}), ("values", {}), ("orders", [["first"]]),
                             ("required", {"return": ["pass"] * 3})]:
            d = example()
            d["cases"]["small"][field] = value
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                evaluate(d)
        with self.assertRaises(ValueError):
            json.loads('{"cases":{"wide":{}, "wide":{}}}', object_pairs_hook=unique)
