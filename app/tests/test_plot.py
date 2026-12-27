"""An aligned chart with a false highlight, misplaced tip or hidden centre must fail."""
from unittest import TestCase

from research.cases.plot import check_strip, tone


class Strip(TestCase):
    def test_threshold_is_inclusive_only_for_the_previous_value(self):
        check_strip([None]*80 + ["low"]*160, 19, 16)
        check_strip([None]*70 + ["new"]*170, 16, 17)
        check_strip([None]*70 + ["prior"]*170, 17, 17)
        with self.assertRaisesRegex(ValueError, "fill"):
            check_strip([None]*70 + ["new"]*170, 17, 17)

    def test_centre_gap_and_small_height_error(self):
        # The correct tip and base alone can survive drawing an overlay through a bar.
        strip = [None]*20 + ["new"]*220
        check_strip(strip, 16, 22)
        with self.assertRaisesRegex(ValueError, "height"):
            check_strip(strip, 16, 21)
        strip[110:130] = [None]*20
        with self.assertRaisesRegex(ValueError, "Gap"):
            check_strip(strip, 16, 22)

    def test_cursor_edges_are_not_a_measurement(self):
        self.assertIsNone(tone(239, 245, 249))
        self.assertIsNone(tone(16, 21, 29))
        self.assertEqual(tone(119, 230, 207), "low")
        self.assertEqual(tone(255, 152, 121), "new")
        self.assertEqual(tone(183, 165, 237), "prior")
        check_strip([None]*72 + ["prior"]*166 + [None]*2, 18, 17)
        with self.assertRaisesRegex(ValueError, "fill"):
            check_strip([None]*240, 18, 17)
