"""Independent enumeration for the two-by-two comparison in research.repeat."""
from collections import Counter
from itertools import permutations, product
import json
from random import Random
import unittest

from research.priorities import unique
from research.repeat import assess, direction, matrices


def model(*rows, orders=None):
    data = {"required": {"원본 유지": ["pass"] * 4},
            "differences": dict(zip("xyzw", rows))}
    if orders is not None:
        data["orders"] = list(map(list, orders))
    return data


def oracle(matrix, side):
    # Two assignments, then drop A1, A2, B1 and B2 in turn.
    pairs = ((0, 3), (1, 2), (2, 3), (0, 1), (1, 3), (0, 2))
    return all(matrix[i] + matrix[j] in (side * 2, side + "=", "=" + side)
               for i, j in pairs)


def expand(row):
    return tuple(map("".join, product(*("AB=" if c == "?" else c for c in row))))


def resolve(rows):
    return "".join(next((v for v in cell if v != "="), "=") for cell in zip(*rows))


class RepeatTest(unittest.TestCase):
    def test_assignments_and_omissions(self):
        totals = Counter()
        for signs in product("AB=?", repeat=4):
            row = "".join(signs)
            observed = assess(model(row))
            want = set()
            for full in expand(row):
                expected = next((side for side in "AB" if oracle(full, side)), "-")
                self.assertEqual(direction(full), expected)
                want.add(expected)
            self.assertEqual(observed["if_all_pass"]["overall"], sorted(want))
            totals["yes" if want == {"A"} else "open" if "A" in want else "no"] += 1
        self.assertEqual(totals, {"yes": 5, "open": 43, "no": 208})
        self.assertEqual(assess(model("A==A"))["result"], "반복 조건 불성립")
        self.assertEqual(assess(model("AA=="))["result"], "반복 조건 불성립")
        self.assertEqual(assess(model("AAAB"))["result"], "반복 조건 불성립")
        self.assertEqual(assess(model("AAA?"))["result"], "판단 유보")
        self.assertEqual(assess(model("AAA="))["result"], "A 우세 반복")

    def test_shared_order_and_separate_goals(self):
        choices = assess(model("AABB", "BBAA"))["if_all_pass"]
        self.assertEqual(choices["overall"], ["-"])
        mixed = assess(model("AA==", "==AA"))["if_all_pass"]
        self.assertEqual(mixed["overall"], ["A"])
        self.assertEqual(mixed["by_goal"], {"x": ["-"], "y": ["-"]})
        losing = assess(model("AAA=", "===B", orders=["xy"]))["if_all_pass"]
        self.assertEqual(losing["by_goal"]["x"], ["A"])
        self.assertEqual(losing["overall"], ["-"])
        shadow = assess(model("BBBB", "????", orders=["xy"]))
        self.assertEqual(shadow["result"], "B 우세 반복")
        self.assertEqual(len(shadow["unresolved"]["y"]), 4)
        self.assertEqual(assess(model("BBBB", "????"))["result"], "판단 유보")

    def test_all_orders_and_subsets(self):
        # Expand raw evidence before ranking. Exercise conflicting and tied chains.
        rng = Random(8309)
        for n in (2, 3, 4):
            orders = list(permutations("xyzw"[:n]))
            for _ in range(128):
                rows = {name: "".join(rng.choices("AB=?", weights=[1, 1, 5, 1], k=4))
                        for name in orders[0]}
                subset = rng.sample(orders, max(1, len(orders)//2))
                complete = list(product(*(expand(row) for row in rows.values())))
                result = {order: {resolve([dict(zip(rows, c))[k] for k in order])
                                  for c in complete} for order in orders}
                self.assertEqual(matrices(rows), set().union(*result.values()))
                self.assertEqual(matrices(rows, subset), set().union(*(result[o] for o in subset)))
        chain = {str(i): "====" for i in range(100)}
        chain.update(dict(a="===A", b="==AB", c="=ABB", d="ABBB"))
        self.assertIn("AAAA", matrices(chain))
        self.assertNotIn("BBBB", matrices(chain))

    def test_required_inputs_and_validation(self):
        for statuses in product(("pass", "fail", "?"), repeat=4):
            data = model("BBBB")
            data["required"]["원본 유지"] = list(statuses)
            result = assess(data)
            expected = ("미검증" if "?" in statuses else "필수조건 미충족"
                        if "fail" in statuses else "B 우세 반복")
            self.assertEqual(result["result"], expected)
            self.assertEqual(result["if_all_pass"]["overall"], ["B"])
        for bad in (None, {}, model(), model("A"), model("AAA!"), model(["A"] * 4),
                    model("ABAA", orders=[]), model("BBBB", orders=["x", "x"]),
                    model("ABBB", "AB==", orders=["yy"]), model("ABBB", orders=["z"]),
                    {**model("AAAA"), "required": {"작업": ["pass"] * 3}},
                    {**model("AAAA"), "orders": None}, {**model("AAAA"), "extra": 1}):
            with self.assertRaises(ValueError):
                assess(bad)
        with self.assertRaises(ValueError):
            json.loads('{"x":"A","x":"B"}', object_pairs_hook=unique)

    def test_not_four_independent_votes(self):
        counts = Counter()
        for a1, a2, b1, b2 in permutations(range(4)):
            first, second = a1 > b1, a2 > b2
            counts["first"] += first
            counts["both"] += first and second
            signs = "".join("A" if a > b else "B" for a in (a1, a2) for b in (b1, b2))
            counts["cross"] += direction(signs) == "A"
        self.assertEqual(counts, {"first": 12, "both": 6, "cross": 4})


if __name__ == "__main__":
    unittest.main()
