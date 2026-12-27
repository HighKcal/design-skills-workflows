"""Cross-check symbolic decisions with every completion and every admissible order."""
from itertools import permutations, product
import json
from pathlib import Path
import unittest

from research.priorities import assess, unique


def model(evidence, *orders, required=("pass", "pass")):
    data = {"required": {"완결": list(required)}, "differences": dict(zip("abcdef", evidence))}
    if orders:
        data["orders"] = list(map(list, orders))
    return data


def exhaustive(evidence, orders):
    outcomes = set()
    for filled in product(*[v if v != "?" else "AB=" for v in evidence]):
        for order in orders:
            outcomes.add(next((filled[i] for i in order if filled[i] != "="), "="))
    return sorted(outcomes)


class PrioritiesTest(unittest.TestCase):
    def test_all_interpretations(self):
        for n in range(1, 6):
            orders = list(permutations(range(n)))
            for evidence in product("AB=?", repeat=n):
                self.assertEqual(assess(model(evidence))["if_both_eligible"], exhaustive(evidence, orders))
                subset = orders[::max(1, len(orders) // 3)]
                permitted = ["".join("abcdef"[index] for index in order) for order in subset]
                actual = assess(model(evidence, *permitted))["if_both_eligible"]
                self.assertEqual(actual, exhaustive(evidence, subset))

    def test_unresolved_or_ineligible(self):
        for req in product(["pass", "fail", "?"], repeat=2):
            for values in product("AB=?", repeat=2):
                result = assess(model(values, required=req))
                if "?" in req:
                    self.assertEqual(result["result"], "미검증")
                elif req == ("fail", "fail"):
                    self.assertEqual(result["result"], "양쪽 미충족")
                elif "fail" in req:
                    self.assertEqual(result["result"], "AB"[req.index("pass")] + "만 충족")
                else:
                    self.assertEqual(result["missing"], {"A": [], "B": []})
                swapped = "".join(values).translate(str.maketrans("AB", "BA"))
                other = assess(model(swapped, required=req[::-1]))
                self.assertEqual(result["result"].translate(str.maketrans("AB", "BA")), other["result"])

    def test_unknown_is_not_a_tie(self):
        self.assertEqual(assess(model("A?"))["result"], "판단 유보")
        fixed = assess(model("A?", "ab"))
        self.assertEqual(fixed["result"], "A 우세")
        self.assertEqual(fixed["unresolved"], ["b"])
        self.assertEqual(assess(model("A?", "ba"))["result"], "판단 유보")
        self.assertEqual(assess(model("A=", "ba"))["result"], "A 우세")
        self.assertEqual(assess(model("=="))["result"], "차이 없음")
        self.assertEqual(assess(model("?", "a"))["if_both_eligible"], ["=", "A", "B"])

    def test_no_partial_or_duplicate_order(self):
        invalid = [None, {}, model(""), model("AB", "a"), model("AB", "aa"), model("AA", "ab", "ab"),
                   model("AB", "abc"), model("AB", "ac"), model("AB", "ba", "ca"), model("X"),
                   model("B", required=("pass",)), model("B", required=("fail", "skip")),
                   dict(model("AB"), orders=[]), dict(model("A"), extra=1), dict(model("A"), required={})]
        for value in invalid:
            with self.subTest(value=value), self.assertRaises(ValueError):
                assess(value)
        with self.assertRaises(ValueError):
            json.loads('{"a":{"x":"?","x":"="}}', object_pairs_hook=unique)

    def test_existing_opposite_contexts(self):
        # Letters from the follow-up in intent.md, not the original 0006.
        rows = Path("research/intent.md").read_text().splitlines()
        self.assertIn("A는 **구간과 한 점을 따로", rows[6])
        decisions = []
        for row in rows[12:15]:
            _, a, b = row.strip("|").split("|")
            for text in (a, b):
                self.assertNotEqual("변화 없음" in text, "12·13·15초 추가" in text)
            decisions.append("=" if ("변화 없음" in a) == ("변화 없음" in b)
                             else "B" if "변화 없음" in a else "A")
        self.assertEqual(decisions, ["B", "=", "A"])
        self.assertEqual(assess(model(decisions))["result"], "판단 유보")
        self.assertEqual(assess(model(decisions, "abc"))["result"], "B 우세")
        self.assertEqual(assess(model(decisions, "cba"))["result"], "A 우세")
        self.assertIn("두 번", Path("research/firstlook.md").read_text().splitlines()[19])
