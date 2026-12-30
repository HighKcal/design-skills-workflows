import unittest

from research.cases.appointments import CALL, adjusted, choices, original
from research.cases.interval import LARGE, PATHS, SETTLE, SMALL, STYLES, commands
from research.cases.interval_more import ADD_HOUR, ONE, scenario, snapshot
from research.cases.interval_repeat import UNDO, extra_paths
from research.cases.interval_side import CONTROLS, LATER_CALL, probes
from research.cases.interval_visit import assignments, classify, matches_visit, validate_sheet


def sample_rows(role):
    result = []
    for code in sorted(assignments(role)):
        pair, reader, order = code[1:].split("-")
        index = int(reader != order)
        work = "D0" + str(index + 1) if pair.startswith("d") else "AB"[index] + "0" + pair[index]
        body = {"xy": [250, 50]} if role == "f" else {"steps": [{"click": [30, 50]}]}
        result.append(dict(id=code, work=work, **body))
    return result


class ScheduleVisitTest(unittest.TestCase):
    def test_sheets(self):
        for role, count in [("f", 24), ("h", 24), ("r", 8)]:
            rows = sample_rows(role)
            self.assertEqual(len(rows), count)
            validate_sheet(rows, role)
            for bad in (rows[:-1], rows[1:] + [rows[1]], [dict(r, work="A01") for r in rows]):
                with self.assertRaises(ValueError):
                    validate_sheet(bad, role)

    def test_wrong_order_slot_and_pair(self):
        for index in (0, 4, 9, 20):
            rows = sample_rows("f")
            rows[index]["work"] = rows[index ^ 1]["work"]
            with self.assertRaises(ValueError):
                validate_sheet(rows, "f")
        rows = sample_rows("f")
        for r in rows:
            r["work"] = r["work"][:2] + "2"
        with self.assertRaises(ValueError):
            validate_sheet(rows, "f")

    def test_outside_the_window(self):
        for point in [[0, 0], [False, 33], [15, 760], [1120, 35]]:
            rows = sample_rows("f")
            rows[4]["xy"] = point
            with self.assertRaises(ValueError):
                validate_sheet(rows, "f")

    def test_visit_limits_and_unchanged_size(self):
        for role, n in (("h", 16), ("r", 32)):
            rows = sample_rows(role)
            rows[0]["steps"] = [{"click": [250, 155]}] * n
            validate_sheet(rows, role)
            for steps in (rows[0]["steps"] + [{"wait": 5}], [{"resize": SMALL}]):
                rows[0]["steps"] = steps
                with self.assertRaises(ValueError):
                    validate_sheet(rows, role)

    def test_scene_boundaries(self):
        self.assertEqual(set(STYLES.values()), set(PATHS))
        self.assertEqual(set(PATHS), set(CONTROLS))
        for style, versions in PATHS.items():
            for path, display in zip(versions, [LARGE, SMALL], strict=True):
                steps = path.plan(display)
                first, pre, post, last = path.scenes()
                self.assertEqual(first, 0)
                self.assertIn("click", steps[pre])
                self.assertEqual(steps[post-1], {"wait": SETTLE})
                for index, label in ((pre, "original"), (pre+1, "shifted"), (post, "shifted"),
                                     (last-1, "shifted"), (last, "called"), (len(steps), "called")):
                    self.assertEqual(classify(path.expected(index)), label)
                tests = probes(style, path, display)
                self.assertEqual(len(tests), 7)
                for name, probe in tests.items():
                    commands(probe.steps, display)
                    label = ("called" if name.startswith("call") or name == "cancel"
                             else "other" if name == "early" else "shifted")
                    self.assertEqual(classify(probe.expected(len(probe.steps))), label)
                early = tests["early"]
                self.assertEqual(early.expected(early.early), original() + (LATER_CALL,))

    def test_move_one_date_before_the_group(self):
        self.assertEqual(set(ONE), set(PATHS))
        self.assertEqual(choices(adjusted((11,))), (870,))
        self.assertEqual(len(ADD_HOUR), 3)
        for style in ONE:
            with self.subTest(style=style):
                steps, cuts = scenario(style)
                first, series, call = cuts
                self.assertLess(first, series)
                self.assertLess(series, call)
                self.assertEqual(call + 2, len(steps))
                self.assertEqual(snapshot(style, cuts, first - 1), original())
                self.assertEqual(snapshot(style, cuts, series - 1), adjusted((11,)))
                at = snapshot(style, cuts, series)
                if style in ADD_HOUR:
                    self.assertEqual(choices(at), (870, 930))
                    self.assertEqual(at[3].start, 960)
                    self.assertEqual(snapshot(style, cuts, len(steps)), at + (LATER_CALL,))
                else:
                    self.assertEqual(choices(at), (870,))
                    self.assertEqual(snapshot(style, cuts, len(steps)), adjusted())

    def test_different_next_commands_at_the_same_point(self):
        for style, paths in PATHS.items():
            for path, size in zip(paths, [LARGE, SMALL], strict=True):
                with self.subTest(style=style, size=size):
                    tests = extra_paths(style, path, size)
                    for case in tests.values():
                        commands(case.steps, size)
                    n = len(path.call)
                    for mode in ("same", "near"):
                        before = tests["before-" + mode]
                        self.assertEqual(before.expected(n - 1), original())
                        self.assertEqual(before.expected(n), original() + (LATER_CALL,))
                        self.assertEqual(before.expected(len(before.steps)), before.expected(n))
                        if style != "ribbon":
                            self.assertEqual(before.expected(n + 1), before.expected(n))
                            continue
                        self.assertEqual(before.expected(n + 1), original())
                        self.assertEqual(before.steps[-1], UNDO)
                        after = tests["after-" + mode]
                        self.assertEqual(before.steps[n-1:n+1],
                                         after.steps[n-1+len(path.shift):n+1+len(path.shift)])
                        self.assertEqual(after.steps[-4], UNDO)
                        self.assertEqual(after.expected(len(after.steps) - 3), adjusted() + (CALL,))
                        self.assertEqual(after.expected(len(after.steps)), adjusted())

    def test_wrong_booking_repaired_before_the_last_frame(self):
        self.assertTrue(matches_visit(["original", "shifted"], "f"))
        self.assertTrue(matches_visit(["shifted", "shifted", "called", "called"], "h"))
        self.assertFalse(matches_visit(["shifted", "other", "called"], "h"))
        self.assertFalse(matches_visit(["original", "called"], "r"))
        self.assertFalse(matches_visit(["original", "shifted", "original", "shifted"], "f"))
        self.assertTrue(matches_visit(["original", "shifted", "called", "called"], "r"))

    def test_missing_or_extra_visit(self):
        for events in (adjusted()[1:], adjusted() + (CALL, CALL), original() + (CALL,)):
            self.assertEqual(classify(events), "other")
        self.assertEqual(classify(reversed(adjusted() + (CALL,))), "called")


if __name__ == "__main__":
    unittest.main()
