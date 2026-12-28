"""Exercise inset changes on the packaged app, with the Android 15 host."""
import unittest

from research.android import junit


class AndroidMoon(unittest.TestCase):
    def test_editing_area_and_system_controls(self):
        report = junit.exercise("examples/moonbook", "tests/fixtures/moon/MoonTest.java")
        self.assertIn("OK (15 tests)", report)
