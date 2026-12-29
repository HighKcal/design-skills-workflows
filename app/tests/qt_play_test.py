"""Exercise the local Qt host, blind hand-off and independent file checks."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import shutil
import socket
import tempfile
import unittest
from unittest.mock import patch

from PySide6.QtCore import qVersion

from research.firstlook import LOCAL
from research.qt_input import validate
from research.qt_play import address, parse_action, request, worker
from research.qt_record import assign, command, compare, inspect, prefer, private, read, sources

GOAL = "메시지를 한 번 바꿔 보세요."


class ReviewerTests(unittest.TestCase):
    def setUp(self):
        pair = tempfile.TemporaryDirectory(dir=LOCAL)
        self.addCleanup(pair.cleanup)
        self.pair = Path(pair.name)
        self.apps = {}
        for tag, color in zip("AB", ("#0c7078", "#662c79")):
            out = self.pair / tag / "out"
            out.mkdir(parents=True)
            app = out / "Main.qml"
            template = Path("tests/fixtures/TwoWindows.qml").read_text()
            app.write_text(template.replace("#0c7078", color))
            self.apps[tag] = app
        self.left, self.right = [LOCAL / (self.pair.name + s) for s in "lr"]
        for reader in (self.left, self.right):
            for place in (reader, private(reader)):
                self.assertFalse(place.exists())
                self.addCleanup(shutil.rmtree, place, ignore_errors=True)

    def deal(self):
        with patch("research.qt_record.secrets.choice", return_value="BA"):
            assign(self.pair, self.left, self.right, [920, 500], [640, 360], 260, qVersion(), GOAL)

    def test_input_and_paths(self):
        self.assertEqual(parse_action("click", ["42", "100"]), {"click": [42, 100]})
        self.assertEqual(parse_action("preedit", [""]), {"preedit": ""})
        self.assertEqual(parse_action("compose", ["한", "ㅂ"]),
                         {"compose": {"commit": "한", "preedit": "ㅂ"}})
        for op, args in (("click", ["1"]), ("wait", ["x"]), ("start", ["x"]),
                         ("compose", ["한"]), ("compose", ["한", "ㅂ", "빛"])):
            with self.assertRaises(ValueError):
                parse_action(op, args)
        for action in ({"move": [5, 500]}, {"click": [-1, 9]}, {"click": [True, 9]},
                       {"preedit": "a\n"}, {"key": "ALT+F4"}, {"text": ""}, {"wait": 0}):
            with self.assertRaises(ValueError):
                validate(action, [920, 500])
        for arg in (None, "한", ["한", "ㅂ"], {"commit": "한"}, {"preedit": "ㅂ"},
                    {"commit": "", "preedit": "ㅂ"}, {"commit": "한", "preedit": ""},
                    {"commit": True, "preedit": "ㅂ"}, {"commit": "한", "preedit": "ㅂ\n"},
                    {"commit": "한" * 512, "preedit": "ㅂ"}, {"commit": "한", "preedit": "ㅂ", "x": 1}):
            with self.subTest(arg=arg), self.assertRaises(ValueError):
                validate({"compose": arg}, [920, 500])
        for started, action, why in [(True, "start", ""), (False, "finish", "done"),
                                      (False, "start", "go"), (True, {"click": [1, 2]}, " "),
                                      (True, {"resize": [300, 200]}, "resize")]:
            with self.assertRaises(ValueError):
                command(action, why, started, [920, 500])
        extra = self.apps["A"].parent / "name.txt"
        extra.touch()
        with self.assertRaises(ValueError):
            self.deal()
        extra.unlink()
        with self.assertRaises(ValueError):
            private(self.pair / "nested")
        self.deal()
        self.assertEqual([], list(self.left.iterdir()))
        self.assertEqual(read(private(self.left) / "1/Main.qml"), sources(self.pair)["B"])
        with self.assertRaises(ValueError):
            self.deal()
        with self.assertRaises(ValueError):
            inspect(self.left)

    def exercise(self, folder, trials, *, no_target=()):
        with socket.socket(socket.AF_UNIX) as listener, ThreadPoolExecutor(max_workers=1) as pool:
            listener.bind(address(folder))
            listener.listen(1)
            serve = pool.submit(worker, folder, listener)
            try:
                for v, actions in enumerate(trials, 1):
                    with self.assertRaises(ValueError):
                        request(folder, {"click": [85, 50]}, "조작부터")
                    first = request(folder, "start")
                    self.assertIn(GOAL, first)
                    self.assertIn(f"관찰 {v}-00-editor.png {v}-00-output.png", first)
                    with self.assertRaises(ValueError):
                        request(folder, "start")
                    with self.assertRaises(ValueError):
                        request(folder, {"key": "F8"}, "")
                    for step, (action, why) in enumerate(actions, 1):
                        reply = request(folder, action, why)
                        self.assertEqual("전달할 곳" in reply, (v, step) in no_target)
                    request(folder, "finish", f"{v}번째 관찰")
                serve.result(timeout=15)
            finally:
                listener.shutdown(socket.SHUT_RDWR)

    def test_combined_input_needs_a_text_target(self):
        self.deal()
        action = parse_action("compose", ["한", "ㅂ"])
        self.exercise(self.left, [[(action, "입력칸 찾기")],
                                  [({"click": [585, 55]}, "입력칸 선택"),
                                   (action, "한을 넣고 다음 음절 시작"),
                                   ({"text": "빛"}, "나머지 확정")]], no_target={(1, 1)})
        _, uses, _ = inspect(self.left)
        self.assertEqual([u["compose"] for u in uses], [1, 1])
        self.assertEqual([u.get("controls", 0) for u in uses], [0, 3])
        self.assertEqual([u.get("noInputTarget", 0) for u in uses], [1, 0])

    def test_revisit_only_after_both_uses(self):
        from research.qt_revisit import examine, reply, show

        with self.assertRaises(ValueError):
            assign(self.pair, self.left, self.right, [920, 500], [640, 360], 260, qVersion(),
                   GOAL, revisit="unspecified")
        self.apps["B"].write_text(self.apps["B"].read_text().replace("#e8edf0", "#f5edcc"))
        assign(self.pair, self.left, self.right, [920, 500], [640, 360], 260, qVersion(),
               GOAL, revisit="reverse")
        for folder in (self.left, self.right):
            with self.assertRaises(ValueError):
                show(folder, 1)
            actions = [({"key": "F8"}, "한 번 올린다")]
            self.exercise(folder, [actions, actions])
            with self.assertRaises(ValueError):
                prefer(folder, "second", "순번 응답 우회")
            with self.assertRaises(ValueError):
                show(folder, 2)
            stray = folder / "revisit-02.png"
            stray.write_bytes((folder / "1-00-editor.png").read_bytes())
            with self.assertRaisesRegex(ValueError, "목록"):
                show(folder, 1)
            stray.unlink()
            first = show(folder, 1)
            self.assertEqual(first.resolve(), folder / "revisit-01.png")
            self.assertEqual(first.read_bytes(), (folder / "2-00-editor.png").read_bytes())
            with self.assertRaises(OSError):
                show(folder, 1)
            with self.assertRaises(ValueError):
                reply(folder, "one", "한 장으로 선택")
            last = show(folder, 2)
            self.assertEqual(last.resolve(), folder / "revisit-02.png")
            self.assertEqual(last.read_bytes(), (folder / "1-00-editor.png").read_bytes())
            reply(folder, "one", "노란 배경에서 키를 누르고 결과를 읽었다.")
            with self.assertRaises(OSError):
                reply(folder, "tie", "선택 바꾸기")
            result = examine(self.pair, folder)
            self.assertEqual(result["order"], result["replay"][::-1])
            self.assertEqual(result["kind"], "one")
            self.assertEqual(result["conditions"]["delay"], 260)
            last.unlink()
            last.write_bytes(first.read_bytes())
            with self.assertRaisesRegex(ValueError, "내용"):
                examine(self.pair, folder)

    def test_same_start_editor_cannot_identify_views(self):
        from research.qt_revisit import show

        assign(self.pair, self.left, self.right, [920, 500], [640, 360], 260, qVersion(),
               GOAL, revisit="same")
        actions = [({"key": "F8"}, "한 번 올린다")]
        self.exercise(self.left, [actions, actions])
        with self.assertRaisesRegex(ValueError, "첫 진행"):
            show(self.left, 1)

    def test_no_action_is_not_a_use_preference(self):
        self.deal()
        self.exercise(self.left, [[], [({"wait": 5}, "기다리기"), ({"text": "비"}, "비를 쓴다")]],
                      no_target={(2, 2)})
        with self.assertRaises(ValueError):
            prefer(self.left, "first", "조작 없이 고르기")
        prefer(self.left, "unknown", "둘 다 조작하지 못했다.")

    def test_source_only_changes_do_not_count_as_different_experiences(self):
        self.apps["B"].write_bytes(read(self.apps["A"]) + b"\n")
        self.deal()
        actions = [({"key": "F8"}, "한 번 올린다")]
        for folder, choice in ((self.left, "first"), (self.right, "second")):
            self.exercise(folder, [actions, actions])
            prefer(folder, choice, "첫 장의 인상")
        report = compare(self.pair, self.left, self.right)
        self.assertEqual(report["sharedPreference"], "unknown")
        for review in report["reviews"]:
            self.assertEqual(review["choice"], "B")
            self.assertTrue(review["sameRoute"] and review["sameViews"])

    def test_pair_and_receipts(self):
        self.deal()
        with self.assertRaises(ValueError):
            prefer(self.left, "first", "too soon")
        actions = [({"text": "비"}, "비를 쓴다"), ({"click": [410, 50]}, "노랑을 볼 것이다"),
                   ({"key": "F8"}, "오른다")]

        def use(folder, choice):
            self.exercise(folder, [actions, actions], no_target={(1, 1), (2, 1)})
            prefer(folder, choice, "표시가 잘 보인다")

        with ThreadPoolExecutor(max_workers=2) as group:
            list(group.map(use, (self.left, self.right), ("first", "second")))
        report = compare(self.pair, self.left, self.right)
        self.assertEqual(report["sharedPreference"], "B")
        self.assertEqual(report["delay"], 260)
        for review in report["reviews"]:
            for result in review["uses"]:
                self.assertEqual(result["noInputTarget"], 1)
                self.assertEqual(result["attempts"], 3)
                self.assertEqual(result["controls"], 2)
                self.assertEqual(result["swaps"], 3)
                self.assertEqual(result["intermediate"], 1)
                self.assertNotIn("missed", result)
        with self.assertRaises(FileExistsError):
            prefer(self.left, "second", "사후 변경")
        with self.assertRaises(ValueError):
            compare(self.pair, self.left, self.left)
        for name in ("1.md", "2-00-output.png", "preference.md"):
            self.assertTrue((self.left / name).exists())
        self.assertFalse(any(p.suffix == ".qml" for p in self.left.iterdir()))
        other = self.apps["A"].read_bytes()
        self.apps["A"].write_text("changed")
        with self.assertRaises(ValueError):
            compare(self.pair, self.left, self.right)
        self.apps["A"].write_bytes(other)
        hidden = private(self.left)
        stream = hidden / "1.jsonl"
        original = read(stream)
        rows = [json.loads(line) for line in original.splitlines()]
        intent = next(row for row in rows if row["type"] == "intent" and row["previous"])
        intent["previous"] = None
        stream.write_bytes(b"".join((json.dumps(r) + "\n").encode() for r in rows))
        with self.assertRaises(ValueError):
            inspect(self.left)
        stream.write_bytes(original.replace("오른다".encode(), "내린다".encode()))
        with self.assertRaises(ValueError):
            compare(self.pair, self.left, self.right)
        stream.write_bytes(original)
        for file in (self.left / "1.md", self.left / "2-00-output.png", hidden / "1/Main.qml",
                     next(hidden.glob("frame-*.png"))):
            temp = file.with_suffix(".saved")
            file.rename(temp)
            with self.subTest(file=file.name), self.assertRaises(ValueError):
                inspect(self.left)
            temp.rename(file)
        self.assertEqual(compare(self.pair, self.left, self.right), report)
