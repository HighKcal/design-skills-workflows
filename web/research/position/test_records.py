"""Keep published tables tied to the anonymous responses and the original draw."""
from collections import Counter
from pathlib import Path
import unittest

from .ballot import read, report
from .design import schedule


HERE = Path(__file__).resolve().parent


class Records(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        body = (HERE / 'ballots.md').read_text()
        draw = int((HERE / 'draw.txt').read_text())
        cls.data = report(body, draw)
        cls.tasks = schedule(draw)
        cls.codes, cls.titles = read(body, draw)
        cls.tables = [row.strip('|').strip().split(" | ")
                      for row in (HERE / 'results.md').read_text().splitlines()
                      if row.startswith("| ") and not row.startswith("| ---")]

    def test_physical_choice_and_identifier_for_every_order(self):
        rows = [r for r in self.tables if r[0].startswith(("x", "y")) and len(r) == 5]
        self.assertEqual(len(rows), 16)
        used = []
        for label, *values in rows:
            pair, width, question = label.split(" ", 2)
            panel = {"첫인상": "appeal", "사용 장면": "craft"}[question]
            for position, value in enumerate(values):
                picked, key = value.split(" · ")
                t = self.tasks[key]
                used.append(key)
                self.assertEqual(t.cell, (pair, int(width), panel))
                self.assertEqual(t.display, ("AB", "BA")[position // 2])
                self.assertEqual(t.account, ("AB", "BA")[position % 2])
                self.assertEqual(picked, t.display[{"first": 0, "second": 1}[self.codes[key]]])
        self.assertEqual(sorted(used), sorted(self.tasks))

    def test_published_subgroups(self):
        rows = [r for r in self.tables if len(r) == 9 and r[0] != "구분"]
        actual = {k: v for k, *v in rows}
        levels = {"전체": dict(self.data['all'], pairs=self.data['pairs'])}
        levels.update({"첫인상": self.data["panel"]["appeal"],
                       "사용 장면": self.data["panel"]["craft"]})
        for name, suffix in (("width", ""), ("pair", ""), ("wave", "차"), ("omit", " 제외")):
            levels.update({str(k) + suffix: v for k, v in self.data[name].items()})
        self.assertEqual(len(rows), len(levels))
        self.assertEqual(set(actual), set(levels))
        for label, data in levels.items():
            values = [str(data["responses"].get(k, 0)) for k in ("first", "second")]
            for key in ("same", "opposite", "display", "account"):
                low, high, n = data[key]
                self.assertEqual(low, high)
                values.append(f"{low}/{n}")
            for key in ("display", "account"):
                if "pairs" not in data:
                    values.append("—")
                else:
                    counts = data["pairs"][key]
                    values.append(f"{counts['stable']}/{sum(counts.values())}")
            self.assertEqual(actual[label], values, label)

    def test_no_missing_and_identify_the_two_paragraph_changes(self):
        self.assertEqual(self.titles, {"as assigned": 64})
        self.assertEqual(self.data['exact']['histogram'], {-4: 64, 0: 128, 4: 64})
        self.assertEqual(self.data['exact']['extreme'], 256)
        self.assertEqual(self.data['pairs']['account'], {"stable": 30, "earlier": 1, "later": 1})
        self.assertEqual(self.data['pairs']['display'], {"stable": 8, "later": 24})
        patterns = Counter("".join(picks) for picks in self.data["cells"].values())
        self.assertEqual(patterns, {"BBAA": 11, "AAAA": 3, "BBAB": 1, "BAAA": 1})
        for key, other, index in (("r39", "r26", 0), ("r57", "r08", 1)):
            a, b = self.tasks[key], self.tasks[other]
            self.assertEqual((a.cell, a.display), (b.cell, b.display))
            self.assertEqual(a.account, b.account[::-1])
            for k in (key, other):
                self.assertEqual(self.codes[k], self.tasks[k].paragraphs[index])
