import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from research.cases.forum_frames import OUTPUT, SMALL, differences, read_frames, schedule, solid_black
from research.firstlook import LOCAL
from research.qt_record import picture

from research.cases.forum import CHANGES, FAULTS, ROUTES, calibration, cards, rehearse, roster


class ForumTests(unittest.TestCase):
    def test_matching_endings_do_not_prove_privacy(self):
        original = tuple(person[:2] for person in roster())
        self.assertEqual(len(original), 5)
        self.assertEqual(original[1], ("서도윤", "낮은담 건축사사무소"))
        self.assertEqual(original[3], ("서도연", "골목문화연구소"))
        self.assertEqual(cards("2p3k4p5k1p")[::2], [*original, original[0]])
        self.assertEqual(cards("2p", "select")[-1], cards("2p")[-1])
        self.assertNotEqual(cards("2p", "select")[1], cards("2p")[1])
        self.assertEqual(cards("4k", "keynext")[-1], original[1])
        self.assertEqual(cards("4p", "keynext")[-1], original[3])

    def test_masked_rehearsal_and_restore(self):
        first, second, _, fourth, _ = [p[:2] for p in roster()]
        for prefix, old in (("", first), ("2p", second)):
            for who, new in (("2", second), ("4", fourth)):
                route = prefix + "b" + who + "rk"
                self.assertEqual(cards(route)[-4:], [None, None, old, new])
        self.assertEqual(cards("b1xnyorp")[-3:], [None, first, CHANGES[1]])
        self.assertEqual(cards("2pb4krk")[-3:], [None, second, fourth])
        self.assertEqual(cards("1xknykop"), [first] * 8 + [CHANGES[1]])
        for symbol, expected in (("1xn", ("이현우", first[1])), ("1yo", (first[0], CHANGES[1][1]))):
            stage = rehearse(symbol)[-1]
            self.assertEqual(stage.value, expected)
            self.assertEqual(stage.audience, first)
            self.assertEqual(cards(symbol + "p2k1p")[-1], expected)

    def test_faults_the_original_set_missed(self):
        self.assertEqual(calibration(ROUTES[:-1])["missed"], ["otheredit", "loadoriginal"])
        route = "4xnyopb2rk4k"
        self.assertEqual(ROUTES[-1], route)
        self.assertEqual(cards(route)[-4:], [CHANGES[4], roster()[1][:2], roster()[1][:2], CHANGES[4]])
        result = calibration()
        self.assertEqual(len(result["missedAtEnd"]), 12)
        self.assertFalse(result["missed"])
        self.assertEqual(result["distinct"], 1 + len(FAULTS))
        self.assertEqual(result["differences"]["otheredit"][-1], (2, 3, 4, 5))
        self.assertEqual(result["differences"]["loadoriginal"][-1], (9,))
        with self.assertRaises(ValueError):
            rehearse("4q")
        with self.assertRaises(ValueError):
            rehearse("4p", "silent")


class ForumFrameTests(unittest.TestCase):
    def test_even_after_the_right_card_returns(self):
        keys = {"1": "one", "4": "four", "black": solid_black()}
        plan, ends = schedule("b4rk", [[{"key": "B"}], [{"click": [100, 200]}],
                                       [{"key": "B"}], [{"key": "F8"}]], SMALL)
        self.assertEqual(ends, [0, 1, 2, 3, 4])
        self.assertEqual([s["card"] for s in plan], ["1", "black", "black", "1", "4"])
        log = [dict(action=step["action"], output=keys[step["card"]],
                    focus=True, frames=[keys[step["card"]]]) for step in plan]
        valid = differences(plan, log, keys)
        self.assertFalse(valid["different"] or valid["intermediate"] or valid["missed"])
        log[1]["frames"] = []
        log[2]["frames"] = ["four", None, keys["black"]]
        log[3]["frames"] = ["four", "one"]
        log[4]["frames"] = ["four", "one", "four"]
        result = differences(plan, log, keys)
        self.assertFalse(result["different"])
        self.assertEqual(result["missed"], [[2, 1]])
        self.assertEqual(result["noSwap"], [1])
        self.assertEqual(result["reverted"], [[4, 1]])
        self.assertEqual(result["intermediate"], [[2, 0, "4"], [3, 0, "4"]])
        log[2].update(output="four", frames=None)
        result = differences(plan, log, keys)
        self.assertEqual(result["unobserved"], [2])
        self.assertEqual(result["different"], [[2, "black", "4"]])
        with self.assertRaises(ValueError):
            differences(plan, log, dict(keys, black="dark"))
        with self.assertRaises(ValueError):
            differences(plan, log[:-1], keys)
        with self.assertRaises(ValueError):
            differences(plan, log, dict(keys, another="one"))

    def test_intent_and_actual_inputs(self):
        select = [{"click": [312, 118]}]
        empty = [{"click": [15, 300]}, {"key": "CTRL+A"}, {"key": "BACKSPACE"}]
        fill = [{"text": CHANGES[1][0]}]
        plan, ends = schedule("1xnp", [select, empty, fill, [{"click": [550, 450]}]], SMALL)
        self.assertEqual(ends, [0, 1, 4, 5, 6])
        self.assertEqual([s["card"] for s in plan], ["1"] * 6 + ["1n"])
        self.assertEqual(plan[-1]["allowed"], ["1", "1n"])
        for route, entries in (("b", [[]]), ("2p", [select]), ("2p", [select, []]),
                               ("2", [[{"click": [3000, 300]}]]), ("2", [[{"resize": SMALL}]])):
            with self.assertRaises(ValueError):
                schedule(route, entries, SMALL)

    def test_actual_saved_content_and_input(self):
        with TemporaryDirectory(dir=LOCAL) as work:
            root = Path(work)
            plan, _ = schedule("b", [[{"key": "B"}]], SMALL)
            rows = []
            for index, step in enumerate(plan):
                row = dict(step=index, action=step["action"], size=SMALL, second=OUTPUT, qt="6",
                           platform="offscreen", delay=240, focus=True, frames=[])
                for label, size in (("editor", SMALL), ("output", OUTPUT)):
                    path = root / f"{index:02}-{label}.png"
                    Image.new("RGB", size, "black" if index else "white").save(path)
                    row[label] = picture(path, size)["pixels"]
                rows.append(row)
            key = rows[1]["output"]
            self.assertEqual(key, solid_black())
            frame = root / f"frame-{key}.png"
            frame.write_bytes((root / "01-output.png").read_bytes())
            rows[1]["frames"] = [key]
            (root / "steps.jsonl").write_text("".join(json.dumps(row) + "\n" for row in rows))
            self.assertEqual(read_frames(root, plan, SMALL, "offscreen", True), rows)
            for p, platform, active in ((plan[:-1], "offscreen", True), (plan, "xcb", True),
                                        (plan, "offscreen", False)):
                with self.assertRaises(ValueError):
                    read_frames(root, p, SMALL, platform, active)
            frame.write_bytes((root / "00-output.png").read_bytes())
            with self.assertRaisesRegex(ValueError, "Intermediate"):
                read_frames(root, plan, SMALL, "offscreen", True)


class ForumControls(unittest.TestCase):
    def test_delivery_cards_and_steps(self):
        from research.cases.forum_audit import CARDS
        from research.cases.forum_frames import LARGE
        from research.cases.forum_play import CONSOLES, TRIALS, program

        table = json.loads(CARDS.read_text())
        self.assertEqual(set(table), set(CONSOLES))
        self.assertEqual(len(table), 4)
        for digest, console in CONSOLES.items():
            self.assertRegex(digest, r"^[a-f0-9]{64}$")
            self.assertEqual(set(table[digest]), {"1", "2", "3", "4", "5", "1+", "4+", "1n", "1o"})
            self.assertEqual(len(set(table[digest].values())), 9)
            for code in table[digest].values():
                self.assertRegex(code, r"^[a-f0-9]{64}$")
                self.assertNotEqual(code, solid_black())
            for dims in (SMALL, LARGE):
                places = console.small if dims == SMALL else console.large
                self.assertEqual(len(set(places.rows)), 5)
                expected = set()
                count = 0
                for route in TRIALS:
                    plan, ends = program(console, route, dims)
                    count += len(plan)
                    expected.update(step["card"] for step in plan)
                    self.assertEqual(len(ends), len(route) + 1)
                    self.assertEqual(ends[-1], len(plan) - 1)
                    for i, op in enumerate(route, 1):
                        action = plan[ends[i]]["action"]
                        if op in "pkbr":
                            self.assertEqual(ends[i], ends[i - 1] + 1)
                            if op == "p":
                                self.assertEqual(action, {"click": list(places.take)})
                            else:
                                self.assertEqual(action, {"key": console.send if op == "k" else console.mask})
                        if op in "12345":
                            self.assertEqual(action, {"click": list(places.rows[int(op) - 1])})
                self.assertEqual(expected, set(table[digest]) | {"black"})
                self.assertEqual(count, 147)
        with self.assertRaises(ValueError):
            program(console, "2z", SMALL)

    def test_plain_and_recorded_are_matched(self):
        from research.cases.forum_audit import paired
        from research.cases.forum_series import conditions, place

        trials = [place(Path("test"), *args) for args in conditions()]
        self.assertEqual(len(trials), 128)
        self.assertEqual(len(set(trials)), 128)
        watch = [{"action": None, "frames": [], "output": "u", "editor": "e"}]
        plain = [dict(watch[0], frames=None)]
        self.assertEqual(paired(watch, plain), {"output": [], "editor": []})
        plain[0]["editor"] = "cursor"
        self.assertEqual(paired(watch, plain), {"output": [], "editor": [0]})
        plain[0]["output"] = "other"
        self.assertEqual(paired(watch, plain), {"output": [0], "editor": [0]})
        for a, b in ((watch, []), ([], []), (plain, watch), (watch, watch),
                     (watch, [dict(plain[0], action={"key": "F5"})])):
            with self.assertRaises(ValueError):
                paired(a, b)

    def test_poster_sequence_and_full_resolution(self):
        from research.cases.forum_frames import LARGE
        from research.cases.forum_play import CONSOLES, program
        from research.cases.forum_views import PICKS

        for console in CONSOLES.values():
            chosen = []
            for route, backend, dims, picks in PICKS:
                plan, ends = program(console, route, dims)
                self.assertEqual(dims, SMALL if backend == "offscreen" else LARGE)
                for n, pane in picks:
                    chosen.append((plan[ends[n]]["card"], pane))
            self.assertEqual(chosen, [("1", "output"), ("1", "editor"), ("1", "editor"),
                                      ("2", "output"), ("black", "editor"), ("2", "editor"),
                                      ("4", "output"), ("4", "editor"), ("4+", "output")])

class LetterControls(unittest.TestCase):
    def test_empty_invisible_and_visible_values_are_distinct(self):
        from research.cases.forum_blank import CASES, FIELDS, correction
        from research.cases.forum_frames import LARGE
        from research.cases.forum_play import CONSOLES, click
        from research.qt_input import validate

        self.assertEqual(tuple(CASES.values()), ("", "   ", "\u3164", "\u180b", "\ufe0f", "\U000e0100", None))
        for console in CONSOLES.values():
            for viewport in (SMALL, LARGE):
                controls = console.small if viewport == SMALL else console.large
                for i, field in enumerate(FIELDS):
                    ordinary = set()
                    for case, value in CASES.items():
                        take = correction(console, viewport, field, case, True)
                        send = correction(console, viewport, field, case, False)
                        for op in [*take, *send]:
                            validate(op, viewport)
                        self.assertEqual(take[:-1], send[:-1])
                        self.assertEqual(take[-1], click(controls.take))
                        self.assertEqual(send[-1], {"key": console.send})
                        self.assertEqual(take[:3], [click(controls.rows[0]), click(getattr(controls, field)),
                                                    {"key": "CTRL+A"}])
                        actual = take[3]
                        if case == "empty":
                            self.assertEqual(actual, {"key": "BACKSPACE"})
                        else:
                            self.assertEqual(actual, {"text": value or CHANGES[1][i]})
                        ordinary.add(json.dumps(take, sort_keys=True))
                    self.assertEqual(len(ordinary), 7)
        for field, case in (("name", "bad"), ("number", "empty")):
            with self.assertRaises(ValueError):
                correction(console, SMALL, field, case, False)

class ProbeRoutes(unittest.TestCase):
    def test_slow_and_quick_probes(self):
        from research.cases.forum_frames import LARGE
        from research.cases.forum_play import CONSOLES, click
        from research.cases.forum_probes import editing, select, successive

        for console in CONSOLES.values():
            for size, other in ((SMALL, LARGE), (LARGE, SMALL)):
                scripts = editing(console, size)
                self.assertEqual(len(scripts), 7)
                for key, actions in scripts.items():
                    self.assertEqual(select(console, key, size), actions)
                self.assertEqual([a["resize"] for a in scripts["stretch"] if "resize" in a],
                                 [other, size, other, size])
                self.assertEqual(scripts["compose"][3:], [{"preedit": "우"}, {"key": "F5"},
                                                           {"text": "우"}, {"key": "F5"}])
            fast = successive(console)
            self.assertEqual(len(fast), 13)
            for key, actions in fast.items():
                self.assertEqual(select(console, key, SMALL), actions)
                with self.assertRaises(ValueError):
                    select(console, key, LARGE)
            self.assertEqual(fast["chosen"], [click(console.small.take), {"key": "CTRL+4"},
                                              click(console.small.take)])
            self.assertEqual(fast["after"][:-1], fast["outside"])
            self.assertNotEqual(fast["chosen"][-1], fast["offset"][-1])
            self.assertEqual(fast["changed"][1], {"key": "CTRL+4"})
            self.assertEqual(fast["mask"], [click(console.cover_small)] * 2)
            with self.assertRaises(ValueError):
                select(console, "other", SMALL)

class VisitTests(unittest.TestCase):
    def test_replay_all_48_desk_predictions_and_visits(self):
        from itertools import groupby

        from research.cases.forum_play import CONSOLES
        from research.cases.forum_visits import schedule as visit_plan, visits, work

        data = visits()
        self.assertEqual(work("12FAB"), "B2")
        self.assertEqual(work("21OBA"), "A2")
        self.assertEqual(len(data["visits"]), 48)
        actions = {task: 0 for task in "OFR"}
        for key, entry in data["visits"].items():
            side = work(key)
            task = key[2]
            console = CONSOLES[data["sources"][side]]
            steps = visit_plan(key, entry, console)
            self.assertEqual([s["card"] for s in steps], entry["shown"])
            self.assertEqual([c for c, _ in groupby(entry["shown"])],
                             {"O": ["1", "2", "black", "2", "4"],
                              "F": ["1", "2", "4", "1"], "R": ["1", "black", "1", "1+"]}[task])
            if task == "O":
                self.assertEqual(steps[-1]["action"], {"key": "F5"})
                self.assertEqual(entry["actions"], [steps[-1]["action"]])
            else:
                self.assertEqual([s["action"] for s in steps[1:]], entry["actions"])
            actions[task] += len(entry["actions"])
            with self.assertRaises(ValueError):
                visit_plan(key, dict(entry, shown=entry["shown"][:-1]), console)
        self.assertEqual(actions, {"O": 16, "F": 80, "R": 135})

    def test_unsupported_or_multiple_predicted_moves(self):
        from research.cases.forum_play import CONSOLES
        from research.cases.forum_visits import schedule as visit_plan, visits

        original = visits()["visits"]["11OAA"]
        for ops in ([], [{"key": "F5"}] * 2, [{"wait": 1}], [{"click": [-1, 10]}]):
            with self.assertRaises(ValueError):
                visit_plan("11OAA", dict(original, actions=ops), next(iter(CONSOLES.values())))
