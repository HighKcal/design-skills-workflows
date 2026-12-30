"""Exercise the two-week 막간 desk with pointer, keyboard and a private X display."""
from dataclasses import replace
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from lab import ROOT
from research.cases.appointments import CALL, DATES, Event, adjusted, choices, match, original

APP = Path("examples/makgan/Main.qml")
PRIVATE = __name__ == "__main__" and sys.argv[1:] == ["_private"]

if PRIVATE:
    sys.path.insert(0, str(ROOT / ".local/qt"))
    os.environ.update(QT_QPA_PLATFORM="xcb", QT_QUICK_BACKEND="software",
                      QT_QUICK_CONTROLS_STYLE="Basic", QML_DISABLE_DISK_CACHE="1", QT_SCALE_FACTOR="1")

from PySide6.QtCore import QPoint, Qt
from PySide6.QtTest import QTest

from research.cases.interval_read import value
from research.qt_pair import desktop, session, virtual, wait
from research.quick import Quick

SMALL, BOOK = [960, 680], [1120, 760]
LATE = replace(CALL, start=930, end=960)
COMMANDS = ("edit", "resume", "cancel", "apply", "add0", "add1", "remove", "toCall",
            "group", "single", "relative", "align", "earlier", "later")


def stamp(minutes):
    return "%02d:%02d" % divmod(minutes, 60)


def span(event):
    return f"{stamp(event.start)} – {stamp(event.end)}"


def sheet(p):
    return {row["name"]: row for row in Quick(p.editor).tree() if row["name"]}


def at(box, dx=0, dy=0):
    x, y, w, h = box["rect"]
    return [round(x + w/2 + dx), round(y + h/2 + dy)]


def press(p, *sequence, delay=34):
    for target in sequence:
        if isinstance(target, list):
            action = {"click": target}
        elif target[0].isupper():
            action = {"key": target}
        else:
            item = sheet(p)[target]
            if not item["enabled"]:
                raise AssertionError(target)
            action = {"click": at(item)}
        p.act(action, delay)


def calendar(p):
    # Read committed values independently of the selected day, draft and history caption.
    raw = value(p.editor, """
        const entries = w.dates.map((day, i) =>
          [day, w.saved.starts[i], w.saved.starts[i]+60, w.story, w.place(i)])
        if (w.saved.call)
          entries.push([w.dates[w.monday],w.saved.call,w.saved.call+30,w.callTitle,""])
        return entries
    """)
    return tuple(Event(*e) for e in raw)


def shared_area(one, two):
    x, y, w, h = one
    a, b, c, d = two
    return max(0, min(x+w, a+c)-max(x, a)) * max(0, min(y+h, b+d)-max(y, b))


class DeskActions(unittest.TestCase):
    def check_book(self, p, day, events, origin=-1):
        self.assertEqual(p.editor.property("day"), day)
        self.assertEqual(p.editor.property("origin"), origin)
        match(calendar(p), events)
        items = sheet(p)
        for event in events:
            if event.title == CALL.title:
                self.assertEqual(items["phone11"]["text"], span(event))
                y1 = items["phone11"]["rect"][1]
                y2 = items["reading11"]["rect"][1]
                self.assertEqual(y1 < y2, event.start < events[3].start)
                if day == 11 and origin != 3:
                    self.assertEqual(items["committedCall"]["text"], span(event))
            else:
                label = items["reading" + str(event.day)]
                self.assertEqual(label["text"], span(event))
                self.assertIn(event.place, items["day" + str(event.day)]["text"])
                if day == event.day and origin != DATES.index(day):
                    key = "bookTime" if day == 11 else "currentTime"
                    self.assertEqual(items[key]["text"], span(event))
        if len(events) == 6:
            self.assertEqual(items["phone11"]["text"], "편집자 제안")
        self.assertTrue(p.sample()[0]["focus"])

    def test_continue_a_draft_from_another_day(self):
        for size in (BOOK, SMALL):
            with self.subTest(size=size), session(APP, size, single=True) as p:
                self.check_book(p, 6, original())
                press(p, "day11", "edit", "apply", "day6", "edit")
                before = adjusted((11,))
                self.check_book(p, 6, before, 1)
                items = sheet(p)
                self.assertEqual(items["apply"]["text"], "집 녹음 4회 변경")
                self.assertIn("15:00", items["align"]["text"])
                self.assertEqual(items["proposal11"]["text"], "16:00 – 17:00")
                press(p, "align", "day8")
                self.check_book(p, 8, before, 1)
                press(p, "resume")
                items = sheet(p)
                self.assertEqual(items["proposal11"]["text"], "이미 같은 시각")
                self.assertEqual(items["apply"]["text"], "집 녹음 3회 변경")
                press(p, "apply", "toCall", "add0", "day8")
                self.check_book(p, 8, adjusted() + (CALL,))
                press(p, "CTRL+Z")
                self.check_book(p, 8, adjusted())
                press(p, "undo")
                self.check_book(p, 8, before)
                press(p, "redo", "CTRL+SHIFT+Z", "day11")
                self.check_book(p, 11, adjusted() + (CALL,))

    def test_edge_of_apply_is_not_add(self):
        # In the old layout the middle was safe. These five rows were not.
        with session(APP, BOOK, single=True) as p:
            press(p, "day11", "edit", "later", "later")
            old = sheet(p)["apply"]["rect"]
            mark = [981, 677]
            self.assertEqual(shared_area(old, [*mark, 1, 1]), 1)
            press(p, mark, mark, delay=45)
            expected = tuple(replace(e, start=960, end=1020) if e.day == 11 else e for e in original())
            self.check_book(p, 11, expected)
            press(p, "add1", "day8", delay=52)
            self.check_book(p, 8, expected + (LATE,))

    def test_both_orders_stay_booked_and_can_still_be_deleted(self):
        for moved, call, button in ((False, LATE, "add1"), (True, CALL, "add0")):
            with self.subTest(phone=call.start), session(APP, SMALL, single=True) as p:
                readings = adjusted() if moved else original()
                if moved:
                    press(p, "edit", "apply")
                press(p, "toCall")
                for dx, dy, ms in ((0, 0, 240), (-16, -12, 35)):
                    zone = sheet(p)[button]
                    press(p, at(zone), at(zone, dx, dy), delay=ms)
                    self.check_book(p, 11, readings + (call,))
                    press(p, "day8", "day11", "edit", "ESC")
                    self.check_book(p, 11, readings + (call,))
                    remove = at(sheet(p)["remove"])
                    press(p, remove, remove)
                    self.check_book(p, 11, readings)
                press(p, button, "remove", "CTRL+Z")
                self.check_book(p, 11, readings + (call,))
                press(p, "CTRL+Z")
                self.check_book(p, 11, readings)

    def test_keyboard_command_finishes_before_the_next_action(self):
        with session(APP, BOOK, single=True) as p:
            press(p, "TAB", "ENTER", "ENTER")
            self.check_book(p, 6, original(), 1)
            press(p, "TAB")
            self.assertTrue(sheet(p)["single"]["focus"])
            press(p, *["TAB"]*5, "ENTER", "ENTER")
            self.check_book(p, 6, adjusted())
            press(p, "TAB", "TAB", "SPACE", "SPACE")
            self.check_book(p, 11, adjusted())
            press(p, "TAB", "TAB")
            self.assertTrue(sheet(p)["add0"]["focus"])
            press(p, "ENTER", "ENTER", "SPACE")
            self.check_book(p, 11, adjusted() + (CALL,))
            press(p, "LEFT", "UP", "DOWN")
            self.check_book(p, 8, adjusted() + (CALL,))

    def test_a_held_delete_cannot_follow_a_previous_phone_booking(self):
        for via_key in (True, False):
            with self.subTest(key=via_key), session(APP, SMALL, single=True) as p:
                press(p, "day11", "edit", "later", "later", "apply",
                      "add0", "remove", "add1", "TAB", "TAB")
                readings = tuple(replace(e, start=960, end=1020) if e.day == 11 else e for e in original())
                self.check_book(p, 11, readings + (LATE,))
                button = sheet(p)["remove"]
                self.assertTrue(button["focus"])
                xy = at(button)
                if p.x11:
                    if via_key:
                        desktop("xdotool", "keydown", "space")
                    else:
                        desktop("xdotool", "mousemove", "--window", p.editor.winId(), *xy, "mousedown", 1)
                elif via_key:
                    QTest.keyPress(p.editor, Qt.Key_Space)
                else:
                    QTest.mousePress(p.editor, Qt.LeftButton, Qt.NoModifier, QPoint(*xy))
                try:
                    wait(42)
                    self.assertTrue(value(p.editor, "return w.activeFocusItem.pressed"))
                    press(p, "CTRL+Z")
                    self.check_book(p, 11, readings)
                    press(p, "CTRL+Z")
                    self.check_book(p, 11, readings + (CALL,))
                finally:
                    if p.x11:
                        ops = ("keyup", "space") if via_key else ("mouseup", 1)
                        desktop("xdotool", *ops)
                    elif via_key:
                        QTest.keyRelease(p.editor, Qt.Key_Space)
                    else:
                        QTest.mouseRelease(p.editor, Qt.LeftButton, Qt.NoModifier, QPoint(*xy))
                wait(48)
                self.check_book(p, 11, readings + (CALL,))
                press(p, "CTRL+Y", "CTRL+Y")
                self.check_book(p, 11, readings + (LATE,))

    def test_adjustment_limit_does_not_jump_to_confirmation(self):
        for limit, tabs, key, other in ((780, 3, "SPACE", "later"), (1020, 4, "ENTER", "earlier")):
            for nav in ("TAB", "SHIFT+TAB"):
                with self.subTest(limit=limit, nav=nav), session(APP, SMALL, single=True) as p:
                    press(p, "TAB", "ENTER", *(["TAB"]*tabs), *([key]*4))
                    self.assertEqual(p.editor.property("anchorStart"), limit)
                    self.assertTrue(sheet(p)["step"]["focus"])
                    press(p, key, nav)
                    self.assertTrue(sheet(p)[other]["focus"])
                    press(p, key)
                    self.check_book(p, 6, original(), 1)
                    self.assertEqual(p.editor.property("anchorStart"), 810 if limit == 780 else 990)


class DraftTests(unittest.TestCase):
    def test_meeting_blocks_the_draft_even_after_an_interruption(self):
        with session(APP, SMALL, single=True) as p:
            press(p, "day11", "add1", "day6", "edit")
            before = original() + (LATE,)
            self.assertFalse(sheet(p)["apply"]["enabled"])
            self.assertIn(span(LATE), sheet(p)["caution"]["text"])
            press(p, at(sheet(p)["apply"]), "day11", "CTRL+Z")
            match(calendar(p), before)
            self.assertNotIn("remove", sheet(p))
            press(p, "resume", "earlier", "apply")
            moved = tuple(replace(e, start=870, end=930) if e.day in (6, 11, 13, 15) else e
                          for e in original())
            match(calendar(p), moved + (LATE,))
            press(p, "CTRL+Z", "day11", "remove", "day6", "edit", "apply")
            match(calendar(p), adjusted())
            self.assertFalse(sheet(p)["redo"]["enabled"])

    def test_different_starts_move_by_the_same_duration(self):
        with session(APP, BOOK, single=True) as p:
            press(p, "day11", "edit", "apply", "day6", "edit", "align", "relative")
            self.assertIn("1시간", sheet(p)["relative"]["text"])
            press(p, "apply", "day11", "add1", "day8")
            events = tuple(replace(e, start=960, end=1020) if e.day == 11 else e for e in adjusted())
            match(calendar(p), events + (LATE,))
            self.assertEqual(sheet(p)["phone11"]["text"], span(LATE))
            press(p, "day6", "edit", "later", "later")
            self.assertFalse(sheet(p)["apply"]["enabled"])
            self.assertIn("17:00", sheet(p)["caution"]["text"])
            press(p, "align", "apply")
            final = tuple(replace(e, start=1020, end=1080) if e.day in (6, 11, 13, 15) else e
                          for e in events)
            match(calendar(p), final + (LATE,))

    def test_no_change_or_cancel_does_not_overwrite_redo(self):
        with session(APP, BOOK, single=True) as p:
            press(p, "edit", "apply", "toCall", "add0", "CTRL+Z", "edit",
                  "earlier", "earlier")
            self.assertEqual(sheet(p)["history"]["text"], "11일 수정안 · 변경 없음")
            self.assertFalse(sheet(p)["apply"]["enabled"])
            press(p, "day15", "ESC", "redo")
            match(calendar(p), adjusted() + (CALL,))
            press(p, "day13", "edit", "apply")
            result = tuple(replace(e, start=960, end=1020) if e.day == 13 else e for e in adjusted())
            match(calendar(p), result + (CALL,))
        with session(APP, BOOK, single=True) as reopened:
            match(calendar(reopened), original())
            self.assertFalse(sheet(reopened)["undo"]["enabled"])

    def test_command_does_not_follow_a_pressed_pointer(self):
        with session(APP, SMALL, single=True) as p:
            press(p, "edit")
            point = QPoint(*at(sheet(p)["apply"]))
            QTest.mousePress(p.editor, Qt.LeftButton, Qt.NoModifier, point)
            match(calendar(p), original())
            press(p, "RIGHT")
            QTest.mouseRelease(p.editor, Qt.LeftButton, Qt.NoModifier, point)
            wait(50)
            match(calendar(p), original())
            press(p, "resume")
            QTest.mousePress(p.editor, Qt.LeftButton, Qt.NoModifier, point)
            outside = QPoint(*at(sheet(p)["cancel"]))
            QTest.mouseMove(p.editor, outside)
            QTest.mouseRelease(p.editor, Qt.LeftButton, Qt.NoModifier, outside)
            wait(50)
            self.assertEqual(p.editor.property("origin"), 1)
            match(calendar(p), original())
            press(p, "apply")
            match(calendar(p), adjusted())

    def test_editing_one_date_does_not_reduce_or_expand_the_next_group(self):
        with session(APP, SMALL, single=True) as p:
            press(p, "edit", "single", "apply")
            match(calendar(p), adjusted((6,)))
            press(p, "day11", "edit", "group", "apply")
            match(calendar(p), adjusted())
            press(p, "day15", "edit")
            self.assertFalse(sheet(p)["group"]["enabled"])
            press(p, "cancel", "day4")
            self.assertNotIn("edit", sheet(p))
            press(p, "day8")
            self.assertNotIn("edit", sheet(p))
            match(calendar(p), adjusted())



class PageTests(unittest.TestCase):
    def check_slot(self, p, cells):
        # Starting and ending exactly at another event are allowed.
        offers = sheet(p)
        count = 0
        for i, phone in enumerate((CALL, LATE)):
            button = "add" + str(i)
            allowed = phone.start in choices(cells)
            self.assertEqual(offers[button]["enabled"], allowed)
            line = offers["gap" + str(i)]
            self.assertLessEqual(line["rect"][0] + line["rect"][2], offers[button]["rect"][0])
            if not allowed:
                press(p, at(offers[button]))
                match(calendar(p), cells)
                continue
            count += 1
            press(p, button)
            match(calendar(p), cells + (phone,))
            labels = sheet(p)
            gap = max(phone.start-cells[3].end, cells[3].start-phone.end)
            if gap:
                self.assertIn("pause", labels)
                _, y, _, h = labels["pause"]["rect"]
                centre = y + h/2
                for k, r in labels.items():
                    if k.startswith("tick"):
                        self.assertGreater(abs(r["rect"][1]-centre), 12)
            else:
                self.assertNotIn("pause", labels)
                self.assertIn("바로", labels["order"]["text"])
            press(p, "remove")
            match(calendar(p), cells)
        return count

    def test_every_half_hour_with_large_text(self):
        count = 0
        for t in range(780, 1021, 30):
            with self.subTest(start=stamp(t)), session(APP, SMALL, single=True) as p:
                press(p, "typeSize", "day11", "edit")
                step = "earlier" if t < 900 else "later"
                press(p, *[step]*(abs(t-900)//30))
                press(p, "apply" if t != 840 else "cancel")
                events = tuple(replace(e, start=t, end=t+60) if e.day == 11 else e for e in original())
                match(calendar(p), events)
                count += self.check_slot(p, events)
        self.assertEqual(count, 14)

    def test_hidden_commands_never_yield_their_area_to_a_different_action(self):
        sequence = ("edit cancel edit apply toCall add0 remove edit later apply "
                    "add1 remove day8 toCall day6 edit day8 resume cancel")
        for size in (SMALL, [1036, 728], BOOK, [1350, 880]):
            with self.subTest(size=size), session(APP, size, single=True) as p:
                for font in ("default", "large"):
                    if font == "large":
                        press(p, "typeSize")
                    for name in sequence.split():
                        before = sheet(p)[name]["rect"]
                        press(p, name, delay=28)
                        items = sheet(p)
                        if name in items or name not in COMMANDS:
                            continue
                        for other in COMMANDS:
                            if other in items and items[other]["enabled"]:
                                self.assertEqual(shared_area(before, items[other]["rect"]), 0,
                                                 (size, font, name, other))
                    press(p, *(["undo"] * 6))
                    self.assertFalse(sheet(p)["undo"]["enabled"])
                    match(calendar(p), original())



class PrivateDesk(unittest.TestCase):
    def test_x11(self):
        from research.xdisplay import prepare
        with tempfile.TemporaryDirectory(dir=ROOT / ".local") as scratch:
            display = prepare(scratch, Path(scratch) / "proof", 1120, 760, None, 60)
            files = [ROOT / p for p in (".local/qt", "lab.py", "research/quick.py",
                     "research/qt_pair.py", "research/qt_input.py", "research/cases/appointments.py",
                     "research/cases/interval_read.py", __file__, APP)]
            cmd = [*display.python_command(files), "-m", "tests.qt_makgan_test", "_private"]
            subprocess.run(cmd, check=True, cwd=ROOT, timeout=145)


if __name__ == "__main__":
    if PRIVATE:
        assert virtual()
        unittest.main(argv=[sys.argv[0], "DeskActions"])
    else:
        unittest.main()
