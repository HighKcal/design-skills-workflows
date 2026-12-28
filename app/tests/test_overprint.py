"""Synthetic 0009 control panel. Simulate touches independently of the trace labels."""
from itertools import product
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from research.cases.overprint import (
    CIRCUIT, PLATES, ROUTES, SIZES, Frame, box, change, contrasts, gesture, inspect, labels,
    paper_view, scenario,
)


def panel(width):
    controls = ("bath", "bridge", "fish", "moon", "right", "left", "present", "edit", "reset")
    return {**{key: [width-30, 20+60*i] for i, key in enumerate(controls)},
            "editPaper": [10, 40, 310, 240], "printPaper": [20, 60, 320, 260]}


def simulate(width, actions):
    bits = [0, 0, 0]
    generation, handoff = 0, False
    for step in actions:
        action, value = next(iter(step.items()))
        if action == "tap":
            x, y = value
            if width - x != 30 or y % 60 != 20:
                raise ValueError("Miss")
            n = y // 60
            if n < 6 and not handoff:
                bits[n // 2] = n % 2
            elif n == 6 and not handoff:
                handoff = True
            elif n == 7 and handoff:
                handoff = False
            elif n == 8 and handoff:
                bits, handoff = [0, 0, 0], False
            else:
                raise ValueError("Wrong page")
        elif action in ("resize", "recreate"):
            generation += 1
            if action == "resize":
                width = value[0]
        elif action == "shot":
            # Binary combination to index in the original order.
            a, b, c = bits
            index = [0, 1, 3, 2, 7, 6, 4, 5][a*4 + b*2 + c]
            yield Frame(value, width, generation, index, "print" if handoff else "edit")
        elif action != "wait":
            raise ValueError("Unexpected action")


class Overprint(unittest.TestCase):
    def setUp(self):
        self.layouts = {str(w): panel(w) for w in SIZES}

    def test_all_directed_changes(self):
        expected = set(product(("bath", "bridge"), ("fish", "moon"), ("right", "left")))
        self.assertEqual(set(PLATES), expected)
        edges = {(i, j) for i, a in enumerate(PLATES) for j, b in enumerate(PLATES)
                 if sum(x != y for x, y in zip(a, b)) == 1}
        self.assertEqual(len(CIRCUIT), 25)
        self.assertEqual(set(zip(CIRCUIT, CIRCUIT[1:])), edges)
        self.assertEqual(change(5, 6), "fish")
        for target in (0, 2, 5):
            with self.assertRaises(ValueError):
                change(0, target)

    def test_touch_order_and_current_mode(self):
        for w in SIZES:
            for route in ROUTES:
                actions, frames = scenario(self.layouts, w, route)
                self.assertEqual(list(simulate(w, actions)), frames)
                if route == "cycle":
                    named = {f.name: f for f in frames}
                    self.assertEqual(named["restoredEdit"], Frame("restoredEdit", w, 1, 4, "edit"))
                    self.assertEqual(named["restoredPrint"], Frame("restoredPrint", w, 2, 5, "print"))
                    for key, step in (("last", 6), ("wrapped", 0), ("next", 0), ("nextPrint", 0)):
                        self.assertEqual(named[key].index, step)

    def test_no_extra_input_or_hard_coded_outcome(self):
        layout = self.layouts["360"]
        layout["present"] = layout["edit"] = []
        layout["settle"] = 600
        layout["5:fish"] = [{"swipe": [180, 458, 180, 200]}, {"tap": [80, 127]}]
        actions, _ = scenario(self.layouts, 360, "cycle")
        self.assertIn({"tap": [80, 127]}, actions)
        self.assertIn({"wait": 600}, actions)
        for invalid in ([360, 6], [True, 8], [{"recreate": True}], [{"shot": "fake"}],
                        [{"swipe": [0, 1, 122, -1]}], [{"wait": -1}], [{}]):
            with self.assertRaises(ValueError):
                gesture(invalid, SIZES[360])
        layout["reset"] = []
        with self.assertRaises(ValueError):
            scenario(self.layouts, 360, "cycle")
        layout["printPaper"] = [0, 0, 0, 160]
        with self.assertRaises(ValueError):
            box(layout, "print", SIZES[360])

    def test_cards_keep_odd_width_and_hide_surrounding_controls(self):
        for width in (297, 302, 323, 336):
            frame = Image.new("RGB", (360, 640), "red")
            h = round(width*2/3)
            region = (9, 51, 9+width, 51+h)
            frame.paste("navy", region)
            frame.putpixel((8+width, 50+h), (1, 2, 3))
            mat = paper_view(frame, region)
            self.assertEqual(mat.size, (360, 260))
            self.assertNotIn((255, 0, 0, 255), {c for _, c in mat.getcolors()})
            x, y = (360-width)//2, (260-h)//2
            self.assertEqual(mat.crop((x, y, x+width, y+h)).convert("RGB").tobytes(),
                             frame.crop(region).tobytes())

    def test_paper_and_text_may_disagree(self):
        cases = {}
        for w in SIZES:
            for route in ROUTES:
                _, frames = scenario(self.layouts, w, route)
                proof = {f.name: dict(paper=f.index, screen=(f.mode, f.index), draws=i,
                                      opaque=True, shape=(300, 200), claims=(True, True))
                         for i, f in enumerate(frames)}
                cases[w, route] = frames, proof
        self.assertFalse(any(contrasts(cases).values()))
        stale = cases[360, "cycle"][1]
        stale["p5"]["paper"] = 4
        stale["restoredEdit"]["screen"] = "wrong caption"
        stale["restoredEdit"]["claims"] = (False, True)
        stale["next"]["draws"] = stale["last"]["draws"]
        cases[412, "sizes"][1]["printOther"]["opaque"] = False
        results = contrasts(cases)
        self.assertEqual(results["handoffPaper"], [(360, 5)])
        self.assertEqual(results["checkDescription"], [(360, "cycle", "restoredEdit", "edit", 4)])
        self.assertEqual(results["duplicates"], [(360, "print", 4, 5)])
        self.assertIn((360, "cycle", "restoredEdit", "edit", 4), results["screen"])
        self.assertNotIn((360, "cycle", "restoredEdit", "edit", 4), results["paper"])
        self.assertEqual(results["transparent"], [(412, "sizes", "printOther", "print", 5)])
        self.assertEqual(results["noPreDraw"], [(360, "cycle", "next", "edit", 0)])

    def test_multiple_labels_unknowns_and_invisible_text(self):
        rect = (20, 50, 340, 250)
        e = Frame("e0", 360, 0, 0, "edit")
        p = Frame("p0", 360, 0, 0, "print")
        proof = dict(intersects=True, selected=False, rect=[19, 50, 322, 202],
                     label="목욕탕 문 닫을 즈음, 옥상 붕어, 오른쪽")
        nodes = [proof, dict(intersects=True, selected=True, rect=[15, 360, 320, 50],
                             text="목욕탕 문 닫을 즈음 · 옥상 붕어 · 오른쪽")]
        self.assertEqual(labels(nodes, rect, e), (True, True))
        nodes.append(dict(intersects=True, selected=False, rect=[180, 460, 60, 40], text="왼쪽"))
        self.assertEqual(labels(nodes, rect, e), (True, True))
        self.assertEqual(labels(nodes, rect, p), (True, False))
        nodes[-1]["intersects"] = False
        self.assertEqual(labels(nodes, rect, p), (True, True))
        proof["rect"][2] = 320  # misses last column
        self.assertEqual(labels(nodes, rect, p), (False, True))
        nodes[1]["selected"] = False
        self.assertEqual(labels(nodes, rect, e), (False, False))

    def test_wrong_generation_or_environment_cannot_substitute_for_recreation(self):
        frame = Frame("again", 360, 2, 5, "print")
        data = dict(width=360, height=640, generation=2, sdk=35, target=35, fontScale=1, views=[],
                    host=dict(archiveContent=False, startUptimeMs=15100, package="studio.app",
                              theme=16974401, minSdk=24, preDraws=0))
        with TemporaryDirectory(dir=".local") as folder:
            dest = Path(folder)
            Image.new("RGB", (360, 640), "gray").save(dest / "again.png")
            record = dest / "again.json"
            record.write_text(json.dumps(data))
            self.assertEqual(inspect(dest, self.layouts, [frame])["again"]["shape"], (300, 200))
            for override in ({"generation": 1}, {"width": 412}, {"target": 34},
                             {"host": {**data["host"], "archiveContent": True}}):
                record.write_text(json.dumps({**data, **override}))
                with self.assertRaises(ValueError):
                    inspect(dest, self.layouts, [frame])
