from dataclasses import replace
import unittest
from research.cases.appointments import CALL, Event, adjusted, choices, fits, match, original


class CalendarTest(unittest.TestCase):
    def test_both_offers_change(self):
        self.assertEqual(choices(original()), (930,))
        self.assertEqual(choices(adjusted()), (870,))
        self.assertEqual(choices(adjusted() + (CALL,)), ())

    def test_both_offers_even_when_the_source_is_a_stream(self):
        self.assertEqual(choices(iter(original())), (930,))
        self.assertEqual(choices(iter(adjusted())), (870,))

    def test_real_days_duration_and_values(self):
        for broken in (dict(day=3), dict(day=False), dict(end=870),
                       dict(start=870.5), dict(title=" "), dict(place=None)):
            with self.subTest(broken=broken), self.assertRaises(ValueError):
                replace(CALL, **broken)
        self.assertEqual(sorted(adjusted() + (CALL,))[3:5],
                         [CALL, Event(11, 900, 960, "유리 정원 낭독", "집 녹음실")])

    def test_endpoints(self):
        for start, expected in [(869, True), (870, True), (871, False), (959, False), (960, True)]:
            with self.subTest(start=start):
                self.assertEqual(fits(adjusted(), start), expected)

    def test_same_count_different_day(self):
        cases = [(4, 6, 11, 13), (6, 8, 11, 15), (4, 11, 13, 15)]
        for days in cases:
            actual = adjusted(days)
            self.assertEqual(sum(a != b for a, b in zip(original(), actual)), 4)
            self.assertEqual(choices(actual), (870,))
            with self.subTest(days=days), self.assertRaises(ValueError):
                match(actual, adjusted())

    def test_only_protecting_the_clock_is_not_enough(self):
        for change in (dict(place="집 녹음실"), dict(end=650), dict(title="표지 문구 통화")):
            bad = tuple(replace(e, **change) if e.day == 8 else e for e in adjusted())
            with self.subTest(change=change), self.assertRaises(ValueError):
                match(bad, adjusted())

    def test_call_once_only(self):
        expected = adjusted() + (CALL,)
        match(reversed(expected), expected)
        for wrong in [expected + (CALL,), expected + (replace(CALL, day=13),),
                      adjusted() + (replace(CALL, day=13),), adjusted()]:
            with self.assertRaises(ValueError):
                match(wrong, expected)


if __name__ == "__main__":
    unittest.main()
