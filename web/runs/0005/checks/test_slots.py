from itertools import product
import unittest

from slots import summarize, pair, counts, MATCHINGS
from rule import compare, CHOICES
from ledger import ledger
from test_ledger import example


class Positions(unittest.TestCase):
    def test_only_real_votes_count(self):
        for vote in ("unknown","weak","tie"):
            self.assertNotIn(pair("AB",vote,"BA",vote),("A","B"))
        with self.assertRaises(ValueError):
            pair("AB","B","AB","second")

    def test_second_every_time(self):
        two = {"AB":"second","BA":"second"}
        result = summarize({"one":two,"two":two})
        self.assertEqual(result["repeat"],["B","A"])
        self.assertEqual(result["reverse"],["both-second"] * 2)
        self.assertEqual(result["cross"],["both-second"] * 2)

    def test_agree_once_per_match(self):
        for joins in MATCHINGS.values():
            self.assertEqual(sorted(k for join in joins for k in join),list(range(4)))
        for row in counts(ledger(example())).values():
            self.assertEqual(len(row),3)
            for summary in row.values():
                self.assertEqual(summary,{"A":16})

    def test_opposite_orders_as_in_frozen_rule(self):
        for first,second in product(CHOICES,repeat=2):
            official=compare({"AB":first,"BA":second})
            detail=pair("AB",first,"BA",second)
            expected="non-directional" if official in ("concern","weak","partial","tie") else official
            self.assertEqual(detail,expected)
