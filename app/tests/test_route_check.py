import unittest
from research.route_check import evaluate


class RouteTests(unittest.TestCase):
    def test_ambiguity_and_missing_results_are_not_successes(self):
        examples = [{"id": n} for n in (1, 2, 3)]
        key = {"1": {"label": "yes"}, "2": {"label": "no"}, "3": {"label": "gray"}}
        responses = {"1": "no", "2": "yes", "3": "yes"}
        totals, mistakes = evaluate(examples, key, responses)
        self.assertEqual(mistakes, ["1", "2"])
        self.assertEqual(totals["gray", "yes"], 1)
        self.assertEqual(totals["yes", "yes"], 0)
        for bad in [{"1": "yes"}, {**responses, "2": None}, {**responses, "4": "no"}]:
            with self.assertRaises(ValueError):
                evaluate(examples, key, bad)
        with self.assertRaises(ValueError):
            evaluate(examples + examples[:1], key, responses)
