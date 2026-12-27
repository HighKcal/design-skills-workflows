import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from lab import ROOT
from research.cases.rehearsal import first_action, keys, pointer, verify_state
from research.compose.run import plan


class RehearsalChecks(unittest.TestCase):
    def test_pair_same_states_and_sizes(self):
        for make, count in [(keys, 88), (pointer, 32)]:
            frames = plan(820, 600, make("G"))[1]
            self.assertEqual(len(frames), count)
            self.assertEqual(frames, plan(820, 600, make("R"))[1])
            if make is keys:
                self.assertEqual([frames[f"{n:02}"] for n in range(1, 7)],
                                 [(820, 600, 1)] * 4 + [(1240, 800, 1)] * 2)
        self.assertEqual(len(plan(820, 600, first_action())[1]), 5)

    def test_suffix_is_not_the_same_distance(self):
        with TemporaryDirectory(dir=ROOT) as directory:
            folder = Path(directory)

            def inspect(cloth, stored):
                nodes = [{"text": ["0.0"]}, {"state": "천 밑에서 0.0 cm"},
                         {"description": [f"객석에서 보는 천 {cloth} cm"]}, {"text": [f"표시로  {stored} cm"]}]
                (folder / "screen.json").write_text(json.dumps({"layers": [{"merged": nodes}]}))
                verify_state(folder, "screen", 0, 80)

            inspect("0.0", "8.0")
            for a, b in [("10.0", "8.0"), ("0.0", "68.0")]:
                with self.subTest(cloth=a, stored=b), self.assertRaises(ValueError):
                    inspect(a, b)
