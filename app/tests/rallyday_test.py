"""Point, correction and input ownership in the independent Flutter example."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageChops

from research.cases.rally import trace
from research.cases.umpire import GAMES, POINTS, SIZES, game, pause
from research.cases.umpire_window import SCRIPT, clicks
from research.flutter.batch import batch
from research.flutter.desktop import preview
from research.xdisplay import prepare


APP = Path("examples/rallyday/main.dart")
MATCHES = {**GAMES, "J": SCRIPT}
TAP = {k: {"tap": xy} for k, xy in POINTS["P"].items()}
WIDE = {"resize": SIZES["W"]}
FOLD = {"resize": SIZES["P"]}
TAB, ENTER, SPACE = [{"key": name} for name in ("TAB", "ENTER", "SPACE")]


def shot(tag):
    return {"shot": tag}


def jobs():
    l, r, u = (TAP[k] for k in "LRU")
    plans = {k: game(POINTS, k, s) for k, s in MATCHES.items()}
    for k, pos in POINTS["P"].items():
        plans["held" + k] = [
            *([l, r] * 4), TAB, {"pump": 500}, shot("tab"),
            {"down": pos}, {"pump": 160}, shot("held"),
            ENTER, {"pump": 180}, shot("typed"), {"up": True}, {"pump": 400}, shot("released"),
            TAP[k], {"pump": 400}, shot("repeat"), ENTER, {"pump": 500}, shot("again"),
        ]
    plans["fold"] = [
        {"down": [269, 340]}, {"pump": 120}, shot("holding"), WIDE, shot("wide"),
        {"up": True}, {"settle": 500}, shot("released"),
        {"tap": [269, 340]}, {"settle": 500}, shot("fresh"),
        {"down": [615, 575]}, FOLD, {"up": True}, {"settle": 500}, shot("still"),
        TAB, shot("tab"), WIDE, shot("focus"), ENTER, shot("used"),
    ]
    plans["keyboard"] = [
        TAB, shot("left"), ENTER, SPACE, ENTER, SPACE, ENTER, shot("swap"),
        SPACE, shot("repeat"), TAB, shot("right"), *([ENTER] * 6), shot("won"),
        ENTER, SPACE, ENTER, shot("blocked"), TAB, shot("undo"), ENTER, shot("active"),
        TAB, shot("back"), SPACE, shot("score"),
    ]
    a, b = {"tap": [95, 500]}, {"tap": [265, 500]}
    plans["scale"] = [
        {"safe": [8, 40, 10, 32]}, {"fontScale": 3}, {"reducedMotion": True}, shot("large"),
        l, r, shot("old"), *([a, b] * 4), a, shot("swap"),
        {"fontScale": 1}, shot("small"), {"fontScale": 3}, {"tap": [180, 680]}, shot("return"),
        b, WIDE, shot("other"), {"fontScale": 1}, shot("normal"), {"fontScale": 3},
        {"tap": [660, 553]}, shot("wideReturn"),
        FOLD, {"safe": [0, 0, 0, 0]}, {"fontScale": 1},
        {"down": [91, 320]}, {"fontScale": 1.7}, {"up": True}, shot("held"),
    ]
    plans["deuce"] = [
        *([l, r] * 4), l, l, *([l, r] * 5), shot("ten"),
        *([r, l] * 90), shot("hundred"), r, r, shot("won"),
        l, r, shot("blocked"), u, shot("reopen"), l, shot("even"), l, l, shot("other"),
    ]
    plans["stop"] = [
        {"down": [90, 320]}, {"pump": 160}, {"cancel": True}, shot("cancel"),
        {"drag": [98, 455, 258, 455, 260]}, shot("drag"),
        {"tap": [180, 300]}, {"tap": [30, 30]}, u, shot("gap"),
        {"tap": [92, 201]}, {"tap": [270, 372]}, shot("body"),
        *([l] * 4), {"pump": 16}, l, shot("sameSpot"), u, u, shot("return"),
    ]
    for n, x, y in [(9, 178, 705), (9, 180, 711), (11, 180, 704)]:
        plans[f"press{n}_{x}_{y}"] = [
            *[a for a in plans["J"][:plans["J"].index(shot(f"J{n:02}"))] if "shot" not in a],
            shot("question"), {"tap": [x, y]}, *pause(), shot("next"),
        ]
    return plans


def read(folder, tag):
    return json.loads((folder / (tag + ".json")).read_text())


def visible(data):
    return [n for n in data["semantics"] if n["label"] and not n["merged"]]


def pixels(folder, tag):
    with Image.open(folder / (tag + ".png")) as frame:
        return frame.convert("RGB")


def changed(folder, first, second):
    return ImageChops.difference(pixels(folder, first), pixels(folder, second)).getbbox()


class RallyDayTest(unittest.TestCase):
    def check_match(self, folder, tag, script):
        previous, history, record = None, [], "먼저 5점을 따면 자리 교대"
        for i, row in enumerate(trace(script)):
            op, size, left, a, right, b, server, won = row.split()
            name = f"{tag}{i:02}"
            view = read(folder, name)
            self.assertEqual(view["size"], SIZES[size])
            header, l, r, note, undo = visible(view)
            for node in (header, l, r, note, undo):
                self.assertFalse(node["hidden"] or node["invisible"], name)
            scores = {left: int(a), right: int(b)}
            if previous and scores != previous:
                who, = [p for p in scores if scores[p] != previous[p]]
                up = scores[who] > previous[who]
                if up:
                    history.append(who)
                else:
                    self.assertEqual(history.pop(), who)
                record = f"{who} {'득점' if up else '1점 취소됨'}, {previous[who]}점에서 {scores[who]}점으로"
                if (max(previous.values()) < 5) != (max(scores.values()) < 5):
                    record += ", 지금 자리를 바꿔 주세요" if up else ", 처음 자리로 돌아가 주세요"
            self.assertEqual(note["label"], record, name)
            previous = scores
            if won == "-":
                self.assertTrue(header["label"].startswith("다음 서브 " + server))
                self.assertIn(("1" if min(scores.values()) >= 10 else "2") + "점마다 서브 교대",
                              header["label"])
            else:
                self.assertEqual(header["label"], won + " 승리, 경기 종료")
            self.assertEqual("tap" in undo["actions"], bool(history))
            if history:
                owner = history[-1]
                count = scores[owner]
                ordinal = "첫" if count == 1 else f"{count}번째"
                label = f"{owner} {ordinal} 득점 취소"
                if count == 5 and min(scores.values()) < 5:
                    label += ". 취소하면 왼쪽 유자 · 오른쪽 밤톨"
                if won != "-":
                    back = list(trace("".join(script.split())[:i] + "U"))[-1].split()[-2]
                    label += ". 취소하면 경기 재개 · " + back + " 서브"
                self.assertEqual(undo["label"], label)
            else:
                self.assertEqual(undo["label"], "마지막 득점 취소")
            # Directly check painted text in each scoring lane, away from the last-change strip.
            for side, person, node in [("왼쪽", left, l), ("오른쪽", right, r)]:
                status = (", 다음 서브" if person == server else "") if won == "-" else (
                    ", 승리" if person == won else ", 공 줍기")
                self.assertEqual(node["label"], f"{side} {person}, {scores[person]}점{status}")
                self.assertEqual("tap" in node["actions"], won == "-")
                x, y, w, h = node["logicalRect"]
                self.assertTrue(x + w <= view["size"][0]/2 if side == "왼쪽" else x >= view["size"][0]/2)
                texts = []
                for item in view["boxes"]:
                    if not item.get("text"):
                        continue
                    u, v, width, height = item["rect"]
                    if x <= u and y <= v and u + width <= x + w and v + height <= y + h:
                        texts.append(item["text"])
                self.assertIn(person, texts)
                self.assertIn(side, texts)
                self.assertEqual([t for t in texts if t.isdecimal()], [str(scores[person])])
                self.assertEqual("+1" in texts, won == "-")
                self.assertEqual("서브" in texts, person == server)
                self.assertEqual("승리" in texts, person == won)

    def inspect(self, base):
        for tag, script in MATCHES.items():
            self.check_match(base / tag, tag, script)
        self.assertIsNone(changed(base / "A", "A22", "A24"))
        for first, last in [("J09", "J11"), ("J13", "J17")]:
            box = changed(base / "J", first, last)
            self.assertIsNotNone(box)
            self.assertTrue(608 <= box[1] < box[3] <= 680)
        for label, actions in jobs().items():
            for a in actions:
                if "shot" not in a:
                    continue
                frame = read(base / label, a["shot"])
                w, h = frame["size"]
                for node in frame["boxes"]:
                    if not node.get("text"):
                        continue
                    x, y, dx, dy = node["rect"]
                    self.assertTrue(-.1 <= x < x+dx <= w+.1 and -.1 <= y < y+dy <= h+.1
                                    and not node["exceeded"], (label, a, node))
            if label.startswith("press"):
                key = label.split("_")[0][5:]
                self.assertEqual(pixels(base / label, "question").tobytes(),
                                 pixels(base / "J", f"J{int(key):02}").tobytes())
                self.assertEqual(pixels(base / label, "next").tobytes(),
                                 pixels(base / "J", "J12").tobytes())

        def match(folder, name, left, right, server, focus=None):
            h, l, r, _, u = visible(read(base / folder, name))
            info = (folder, name)
            self.assertTrue(l["label"].startswith("왼쪽 " + left + "점"), info)
            self.assertTrue(r["label"].startswith("오른쪽 " + right + "점"), info)
            self.assertTrue(h["label"].startswith(server), info)
            if focus:
                self.assertTrue({"L": l, "R": r, "U": u}[focus]["focused"], info)

        def live(folder, name, a, b, who="밤톨", focus=None):
            champs = (f"유자, {a}", f"밤톨, {b}")
            if max(a, b) >= 5:
                champs = champs[::-1]
            match(folder, name, *champs, "다음 서브 " + who, focus)

        for k in "LRU":
            label = "held" + k
            for state in ("tab", "held"):
                live(label, state, 4, 4, focus="L")
            for state in ("typed", "released"):
                live(label, state, 5, 4, focus="L")
            live(label, "repeat", *{"L": (5, 5, "유자"), "R": (6, 4, "유자"), "U": (4, 4)}[k])
            live(label, "again", *{"L": (5, 6, "유자"), "R": (6, 5, "유자"), "U": (5, 4)}[k])
        for label, scenes in [("fold", ["holding", "wide", "released"]), ("scale", ["large", "old"]),
                              ("stop", ["cancel", "drag", "gap"])]:
            for name in scenes:
                live(label, name, 0, 0)
        for name in ["fresh", "still", "tab", "focus"]:
            live("fold", name, 1, 0, focus="L" if name in ["tab", "focus"] else None)
        live("fold", "used", 2, 0, "유자", "L")
        live("scale", "swap", 5, 4)
        live("scale", "other", 4, 5)
        live("scale", "normal", 4, 5)
        live("scale", "small", 5, 4)
        for small, big in [("small", "swap"), ("normal", "other")]:
            def heights(key):
                boxes = read(base / "scale", key)["boxes"]
                return {text: max(n["rect"][3] for n in boxes if (n.get("text") or "").startswith(text))
                        for text in ("5", "4", "지금", "취소하면")}
            normal, larger = heights(small), heights(big)
            for text, size in normal.items():
                self.assertGreater(larger[text], size, (text, size, larger[text]))
        for name in ["return", "wideReturn", "held"]:
            live("scale", name, 4, 4)
        live("stop", "body", 1, 1, "유자")
        live("stop", "sameSpot", 5, 2, "유자")
        live("stop", "return", 4, 1)
        live("keyboard", "swap", 5, 0, focus="L")
        live("keyboard", "repeat", 5, 1, "유자", "L")
        for name in ("won", "blocked", "undo"):
            match("keyboard", name, "밤톨, 1", "유자, 11", "유자 승리", "U" if name == "undo" else None)
        live("keyboard", "active", 10, 1, "유자", "U")
        live("keyboard", "score", 10, 2, focus="L")
        for n, key in [(10, "ten"), (100, "hundred"), (101, "even")]:
            live("deuce", key, n, n)
        for key in ["won", "blocked"]:
            match("deuce", key, "밤톨, 100", "유자, 102", "유자 승리")
        live("deuce", "reopen", 101, 100, "유자")
        match("deuce", "other", "밤톨, 103", "유자, 101", "밤톨 승리")

    def compare(self, base, desktop, tag):
        before, prev_winner = None, "-"
        for i, row in enumerate(trace(MATCHES[tag])):
            _, _, left, a, right, b, server, winner = row.split()
            key, source = f"J{i:02}", f"{tag}{i:02}"
            semantics = visible(read(base / tag, source))
            self.assertEqual([n["liveRegion"] for n in semantics], [True, False, False, True, False])
            labels = [n["label"] for n in semantics]
            native = [n for n in read(desktop, key) if n["name"]]
            self.assertEqual(labels, [n["name"] for n in native], source)
            self.assertEqual([k for k, n in enumerate(native) if "Tap" in n["actions"]],
                             [4] if winner != "-" else [1, 2, 4] if i else [1, 2])
            calls = [e["text"] for e in read(desktop, key + ".events")
                     if e["kind"] == "object:announcement"]
            scores = {left: int(a), right: int(b)}
            expected = []
            if before and scores != before:
                who, = [p for p in scores if scores[p] != before[p]]
                action = "득점" if scores[who] > before[who] else "1점 취소됨"
                line = [who + " " + action]
                if max(before.values()) < 5 <= max(scores.values()):
                    line.append("지금 자리를 바꿔 주세요")
                if max(scores.values()) < 5 <= max(before.values()):
                    line.append("처음 자리로 돌아가 주세요")
                if prev_winner != "-":
                    line.append("경기 재개")
                line.append(f"왼쪽 {left} {a}점, 오른쪽 {right} {b}점")
                if winner != "-":
                    other = left if right == winner else right
                    line.append(f"{winner} 승리, {other} 공 줍기")
                else:
                    line.append(f"{server} 서브")
                expected.append(". ".join(line))
            self.assertEqual(calls, expected, source)
            before, prev_winner = scores, winner
        if tag == "J":
            box = changed(desktop, "J09", "J11")
            self.assertTrue(box and 608 <= box[1] < box[3] <= 680)

    def test_game_and_window(self):
        with TemporaryDirectory(dir=".local") as work:
            root = Path(work).resolve()
            base, bundle = root / "widgets", root / "bundle"
            batch(APP, base, *SIZES["P"], jobs())
            self.inspect(base)
            preview(APP, build=bundle)
            for tag in ("J", "A"):
                case = root / tag
                case.mkdir()
                desktop = case / "window"
                # The window runner numbers all its shots with J, even for game A.
                display = prepare(case, desktop, *SIZES["P"], clicks(MATCHES[tag]), 60, gtk=True, events=True)
                display.exercise([bundle / "preview", "360", "760", display.title], [bundle])
                self.compare(base, desktop, tag)
