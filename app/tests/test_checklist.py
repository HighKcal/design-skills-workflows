"""Catch false passes when equal completion totals come from different lists."""
from pathlib import Path
import unittest

from research.checklist.run import validate
from research.checklist.setup import manifest


def sample():
    rows = []
    for n in range(1, 5):
        for mask in range(2 ** n):
            # Use item identities; the row order happens to be alphabetical here.
            slots = "0" + "".join("1" if mask & 1 << i else "0" for i in range(n))
            ids = [i for i, state in enumerate(slots, 1) if state == "0"]
            message = (str(len(ids)) + " " if len(ids) > 1 else "") + "할일 완료"
            rows.append(f"n={n} mask={mask} equal_time=false before={slots} after={'1'*(n+1)} "
                        f"ids={ids} message={message} reopen={'0'*(n+1)} undo={slots} draft={slots}")
    rows.extend(rows[i].replace("time=false", "time=true") for i in (0, 1, 3, 4))
    return rows + ["equal timestamp stress cases: ok", "-> 00101 in order P,A,B,C,outside",
                   "leaf: 011", "010001 | snooze deletion requests on [1, 3]"]


def reverse(rows):
    return rows[:30][::-1] + rows[30:]


class ChecklistTest(unittest.TestCase):
    def test_inputs(self):
        paths = manifest()
        self.assertEqual(sum(p.endswith(".jar") for p in paths), 3)
        self.assertEqual(len({Path(p).name for p in paths}), len(paths))

    def test_distinct_histories(self):
        rows = sample()
        groups = validate(rows, reverse(rows))
        self.assertEqual(groups["111", "2 할일 완료"], {"001", "010"})

    def test_same_count_and_wrong_member(self):
        for old, new in (("undo=010", "undo=001"), ("draft=010", "draft=001"),
                         ("[1, 3]", "[1, 2]"), ("2 할일", "3 할일"),
                         ("reopen=000", "reopen=010")):
            rows = sample()
            self.assertIn(old, rows[3])
            rows[3] = rows[3].replace(old, new)
            with self.subTest(new=new), self.assertRaises(ValueError):
                validate(rows, reverse(rows))

    def test_duplicate_case_or_no_reversal(self):
        rows = sample()
        with self.assertRaises(ValueError):
            validate(rows, rows)
        rows[4] = rows[3]
        with self.assertRaises(ValueError):
            validate(rows, reverse(rows))
