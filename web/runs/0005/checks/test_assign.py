"""Exercise all presentations using distinct placeholders, before accepting any real readers."""
import contextlib
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from assign import (PAIRS, SIDES, assignments, ask, expected, files, pack, packet, panels,
                    prompts, sha256)


class Presentations(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory(dir='work/0005')
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.sources = {s: {part: self.root / s / part for part in ("out", "views")} for s in SIDES}
        self.records = {}
        self.jobs = assignments()
        for side in SIDES:
            for pair in PAIRS:
                folder = self.sources[side]["out"] / pair
                folder.mkdir(parents=True)
                code = (side + pair).encode()
                for f in files:
                    (folder / f).write_bytes(code + f.encode())
                value = sha256(code + b"index.html").hexdigest()
                info = {"id": value, "history": [], "notes": {}}
                info["files"] = {f: sha256((folder/f).read_bytes()).hexdigest() for f in files}
                self.records[value] = info
                kind = pair[0]
                for role, key in expected[kind].items():
                    info["notes"][role] = {"key": key, "width": 390 if kind == "x" else 1440,
                                           "bytes": code + role.encode()}
                gallery = self.sources[side]["views"] / pair
                gallery.mkdir(parents=True)
                for w, h in ((390,844),(1440,900)):
                    for axis, names in panels[str(w)].items():
                        for name in names:
                            png = b"\x89PNG\r\n\x1a\n" + bytes(8) + w.to_bytes(4) + h.to_bytes(4)
                            (gallery / (name + ".png")).write_bytes(png + code + name.encode())
                            info["history"].append({"name": name, "steps": [] if axis == "appeal" else ["m 2 2"],
                                "key": expected[kind]["flow" if name.endswith("-flow") else "handoff"]})
                            entry = info["history"][-1]
                            entry["y"] = 0
                            entry["png"] = sha256((gallery/(name+".png")).read_bytes()).hexdigest()
                            body = json.dumps([value,name,entry["key"],entry["steps"],0,entry["png"]],
                                              ensure_ascii=False, separators=(",",":"))
                            entry["stamp"] = sha256(body.encode()).hexdigest()

    def test_all_packets(self):
        dest = self.root / "read"
        with contextlib.redirect_stdout(io.StringIO()):
            for check in (False, True):
                pack(dest, self.sources, self.records, check)
        self.assertEqual(len(list(dest.iterdir())), 144)
        for k, row in self.jobs.items():
            data = packet(k, row, self.sources, self.records)
            task = row["pair"][0]
            if k.startswith("u"):
                self.assertEqual(set(data), {"plan.json", *["site/"+f for f in files]})
                plan = json.loads(data["plan.json"])
                self.assertEqual(plan["width"], int(row["width"]))
                self.assertEqual(bool(plan["start"]), row["role"] == "handoff")
                steps = [[v["mode"], v["question"]] for v in plan["stages"]]
                self.assertEqual(steps, ask[task][row["role"]])
                self.assertEqual(data["site/index.html"], (row["side"]+row["pair"]+"index.html").encode())
            elif k.startswith("v"):
                prompt = data.pop("question.txt").decode()
                craft = row["panel"] == "craft"
                self.assertEqual(ask[task]["purpose"] in prompt, craft)
                self.assertEqual([q in prompt for q in prompts], [not craft, craft])
                self.assertEqual(len(data), 6 if craft else 2)
                ids = ([5,6,7] if row["width"] == "390" else [8,9,10]) if craft else [
                    2 if row["width"] == "390" else 1]
                for i, pos in enumerate(("first", "second")):
                    for j, n in enumerate(ids, 1):
                        sig = data[f"{pos}-{j}.png"][24:].decode()
                        self.assertTrue(sig.startswith(row["order"][i] + row["pair"] + f"{n:02}-"))
            else:
                self.assertEqual(set(data), {"question.txt","note.txt"})
                self.assertEqual(data["question.txt"].decode().strip(), ask[task]["note"])
                self.assertEqual(data["note.txt"], (row["side"] + row["pair"] + row["role"]).encode())

    def test_same_dimensions_do_not_establish_presentation_identity(self):
        dest = self.root / "read"
        with contextlib.redirect_stdout(io.StringIO()):
            pack(dest, self.sources, self.records, False)
            wrong = dest / "v03/first-2.png"
            wrong.write_bytes((dest / "v03/first-1.png").read_bytes())
            with self.assertRaisesRegex(AssertionError, "unexpected reading material"):
                pack(dest, self.sources, self.records, True)
            wrong.unlink()
            folder = self.sources["A"]["views"] / "x1"
            one, two = [folder / (name + ".png") for name in panels["390"]["craft"][:2]]
            original = one.read_bytes()
            one.write_bytes(two.read_bytes())
            with self.assertRaisesRegex(AssertionError, "scene mismatch"):
                pack(dest, self.sources, self.records, True)
            one.write_bytes(original)
            file = self.sources["B"]["out"] / "x2/index.html"
            record = self.records[sha256(file.read_bytes()).hexdigest()]
            next(r for r in record["history"] if r["name"] == "09-1440-handoff")["steps"] = ["c 30 80"]
            with self.assertRaisesRegex(AssertionError, "different recorded input path"):
                pack(dest, self.sources, self.records, True)

    def test_consistent_stamp_with_the_wrong_subject(self):
        identity, info = next(iter(self.records.items()))
        for scene in ("05-390-flow","10-1440-end"):
            row = next(r for r in info["history"] if r["name"]==scene)
            saved = row.copy()
            row["key"] = expected["x"]["handoff" if scene.endswith("-flow") else "flow"]
            stamp = [identity,scene,row["key"],row["steps"],row["y"],row["png"]]
            row["stamp"] = sha256(json.dumps(stamp,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
            with contextlib.redirect_stdout(io.StringIO()), self.assertRaisesRegex(AssertionError, "scene selection"):
                pack(self.root / "wrong", self.sources, self.records, False)
            row.update(saved)

    def test_wrong_note_and_handoff(self):
        for k in ("u03", "n01"):
            row = self.jobs[k]
            file = self.sources[row["side"]]["out"] / row["pair"] / "index.html"
            info = self.records[sha256(file.read_bytes()).hexdigest()]
            if k[0] == "u":
                for scene in info["history"]:
                    scene["key"] = ["false",0]
            else:
                info["notes"][row["role"]]["width"] = 1440
            with self.assertRaises(AssertionError):
                packet(k, row, self.sources, self.records)


if __name__ == "__main__":
    unittest.main()
