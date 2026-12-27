from itertools import product
import unittest

from research.cases.series import assert_bookmarks, crossing_ranges, expand


class Series(unittest.TestCase):
    def test_prior_high_and_exact_thresholds(self):
        # Higher, previously high and newly over do not mean the same thing.
        self.assertEqual(crossing_ranges([16, 18, 16, 12, 20], [17, 21, 17, 16, 19], 16),
                         [(1, 1), (3, 3)])
        self.assertEqual(crossing_ranges([17, 11], [22, 16], 16), [])

    def test_first_and_last_without_padding(self):
        self.assertEqual(crossing_ranges([1] * 6, [6, 5, 2, 0, 9, 4], 3), [(1, 2), (5, 6)])
        self.assertEqual(crossing_ranges([2], [5], 2), [(1, 1)])
        self.assertEqual(crossing_ranges([2] * 7, [4] * 7, 3), [(1, 7)])

    def test_all_short_arrangements(self):
        for flags in product([0, 1], repeat=8):
            groups = crossing_ranges([0] * 8, flags, 0)
            covered = [t for bounds in groups for _, t in sorted(expand(0, bounds))]
            self.assertEqual(covered, [i for i, flag in enumerate(flags, 1) if flag])
            self.assertTrue(all(x[1] + 1 < y[0] for x, y in zip(groups, groups[1:])))

    def test_same_count_cannot_mask_wrong_peer_or_duplicate(self):
        baseline = [(0, 2), (1, 2), (2, 1)]
        wanted = set(baseline) | expand(1, (1, 3))
        self.assertEqual(len(wanted), 5)
        assert_bookmarks([*baseline, (1, 3), (1, 1)], wanted)
        for changed in [[*baseline, (1, 1), (1, 1)], [*baseline, (0, 1), (1, 3)],
                        [*wanted, (1, 2)], [*baseline, (1, 3)]]:
            with self.subTest(changed=changed), self.assertRaises(ValueError):
                assert_bookmarks(changed, wanted)

    def test_reject_unpaired_blank_non_numeric_or_inverted(self):
        for previous, current in [([], []), ([2], [2, 5]), ([True], [2]),
                                  ([1], [float("nan")]), ([1], [None])]:
            with self.assertRaises(ValueError):
                crossing_ranges(previous, current, 3)
        for pair in [(0, 0), (9, 3), (1, True)]:
            with self.assertRaises(ValueError):
                expand(1, pair)


if __name__ == "__main__":
    unittest.main()
