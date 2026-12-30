"""Close only the audience window, then recover on Qt offscreen and private X11."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from lab import ROOT

APP = Path("examples/han-kan/Main.qml")

if __name__ == "__main__" and sys.argv[1:] == ["_private"]:
    sys.path.insert(0, str(ROOT / ".local/qt"))
    os.environ.update(QT_QPA_PLATFORM="xcb", QT_QUICK_BACKEND="software",
                      QT_QUICK_CONTROLS_STYLE="Basic", QML_DISABLE_DISK_CACHE="1", QT_SCALE_FACTOR="1")

from PySide6.QtCore import QPoint, Qt
from PySide6.QtGui import QGuiApplication, QInputMethodEvent
from PySide6.QtTest import QTest
from PySide6.QtQml import qmlEngine

from research.qt_pair import desktop, digest, exposed, screen, session, virtual, wait


def state(desk):
    result = {}
    for key in ("entries", "live", "pick", "parked", "next", "covered"):
        value = desk.property(key)
        result[key] = value.toVariant() if hasattr(value, "toVariant") else value
    return result


def keys(desk, *sequence):
    for key in sequence:
        QTest.keyClick(desk, getattr(Qt, "Key_" + key))


def click(desk, x, y):
    QTest.mouseClick(desk, Qt.LeftButton, Qt.NoModifier, QPoint(x, y))


def labels(win):
    engine = qmlEngine(win)
    collect = engine.evaluate("""(function visit(item) {
        if (!item.visible || item.opacity <= 0) return [];
        const found = typeof item.text === "string" && typeof item.truncated === "boolean"
            ? [item.text] : [];
        for (const child of item.children) found.push(...visit(child));
        return found;
    })""")
    result = collect.call([engine.newQObject(win.contentItem())])
    if result.isError():
        raise ValueError(result.toString())
    return result.toVariant()


def input_text(pair, text):
    pair.act({"text": text}, 32)


def wait_for_return():
    wait(QGuiApplication.styleHints().mouseDoubleClickInterval() + 200)


class WindowTests(unittest.TestCase):
    def card(self, p, person, office):
        self.assertEqual(labels(p.output), ["한 칸의 도시", person, office])
        self.assertTrue(exposed(p.output))
        self.assertEqual(p.output.size().toTuple(), (960, 540))
        return digest(screen(p.output))

    def check_focus(self, p):
        self.assertEqual(QGuiApplication.focusWindow(), p.editor)
        if p.x11:
            self.assertEqual(int(desktop("xdotool", "getwindowfocus")), p.editor.winId())

    def test_interrupt(self):
        # Pair.act/sample reject any window loss. Use direct QTest during the interruption.
        for mode in ("close", "hide", "showMinimized"):
            for covered in (False, True):
                with self.subTest(mode=mode, covered=covered), session(APP, [1120, 720]) as p:
                    d, out = p.editor, p.output
                    p.act({"key": "F5"}, 535)
                    old = self.card(p, "서도윤", "낮은담 건축사사무소")
                    p.act({"key": "CTRL+4"}, 32)
                    p.act({"key": "F3"}, 32)
                    input_text(p, "서도영")
                    if covered:
                        p.act({"key": "F8"}, 535)
                    p.act({"key": "F2"}, 32)
                    input_text(p, "서도은")
                    p.act({"key": "TAB"}, 32)
                    input_text(p, "낮은돌 설계실")
                    p.act({"key": "CTRL+Z"}, 65)
                    saved = state(d)
                    self.assertEqual([saved[k] for k in ("pick", "parked", "next", "covered")],
                                     [1, 3, 3, covered])
                    self.assertEqual([len(saved["entries"][1][k]) for k in ("past", "future")], [1, 1])
                    expected = digest(screen(out))
                    if covered:
                        black = screen(out)
                        black.fill(Qt.black)
                        self.assertEqual(expected, digest(black))
                    p.watch.take()
                    getattr(out, mode)()
                    wait(120)
                    self.assertFalse(exposed(out))
                    self.assertFalse(d.property("outputReady"))
                    self.assertFalse(d.property("allowed"))
                    status = labels(d)
                    self.assertIn("관객 창 최소화" if mode == "showMinimized" else "관객 창 닫힘", status)
                    self.assertIn("관객 창 다시 열기", status)
                    self.assertIn("마지막 장", status)
                    self.assertNotIn("지금 무대", status)
                    self.assertNotIn("무대", status)
                    keys(d, "F5", "F8")
                    click(d, 940, 450)
                    wait(135)
                    self.assertEqual(state(d), saved)
                    # Exclude notifications received while minimized from the return sample.
                    p.watch.take()
                    if mode == "hide":
                        click(d, 285, 260)
                    else:
                        keys(d, "F6")
                    wait_for_return()
                    self.assertTrue(d.property("outputReady"))
                    self.check_focus(p)
                    self.assertEqual(state(d), saved)
                    frames, _ = p.watch.take()
                    self.assertTrue(frames)
                    # When X11 maps a window, two notifications can precede
                    # the first queued read. Never count a skipped frame as seen.
                    if p.x11 and frames[0] is None:
                        print(f"X11 {mode} covered={covered}: first swap unobserved", file=sys.stderr)
                        frames = frames[1:]
                    self.assertEqual(set(frames), {expected})
                    self.assertEqual(digest(screen(out)), expected)
                    if covered:
                        keys(d, "F8")
                        wait(160)
                    self.assertEqual(self.card(p, "서도윤", "낮은담 건축사사무소"), old)
                    QTest.keyClick(d, Qt.Key_Y, Qt.ControlModifier)
                    wait(65)
                    self.assertIn("낮은돌 설계실", labels(d))
                    keys(d, "F5")
                    wait(535)
                    fixed = self.card(p, "서도은", "낮은돌 설계실")
                    self.assertEqual(d.property("pick"), 3)
                    self.assertIn("서도영 보내기", labels(d))
                    keys(d, "F5")
                    wait(140)
                    remote = self.card(p, "서도영", "골목문화연구소")
                    self.assertEqual(len({old, fixed, remote}), 3)
                    self.assertEqual(p.watch.take()[0], ([old] if covered else []) + [fixed, remote])

    def test_close_before_presentation(self):
        with session(APP, [1120, 720]) as p:
            d, out = p.editor, p.output
            p.act({"key": "F5"}, 520)
            saved = state(d)
            original = digest(screen(out))
            keys(d, "F5")
            self.assertIsNotNone(d.property("sending").toVariant())
            out.close()
            wait(80)
            self.assertEqual(state(d), saved)
            # Restoring the output and immediately repeating send must not skip a card.
            keys(d, "F6", "F5", "F8")
            wait_for_return()
            self.assertTrue(d.property("outputReady"))
            self.assertEqual(state(d), saved)
            self.assertEqual(digest(screen(out)), original)
            keys(d, "F5")
            wait(180)
            self.assertEqual(state(d)["live"]["person"], "문가람")
            self.assertIn("문가람", labels(out))
            self.assertNotEqual(digest(screen(out)), original)

    def test_mouse_release_after_return(self):
        with session(APP, [1120, 720]) as p:
            d, out = p.editor, p.output
            original = digest(screen(out))
            saved = state(d)
            for pt in (QPoint(940, 450), QPoint(449, 28)):
                QTest.mousePress(d, Qt.LeftButton, Qt.NoModifier, pt)
                wait(24)
                out.showMinimized()
                wait(65)
                # External return without using our button.
                out.showNormal()
                d.requestActivate()
                wait_for_return()
                self.assertTrue(d.property("outputReady"))
                QTest.mouseRelease(d, Qt.LeftButton, Qt.NoModifier, pt)
                wait(75)
                self.assertEqual(state(d), saved)
                self.assertEqual(digest(screen(out)), original)
            click(d, 940, 450)
            wait(200)
            self.card(p, "서도윤", "낮은담 건축사사무소")

    def test_reveal_then_lose(self):
        with session(APP, [1120, 720]) as p:
            d, out = p.editor, p.output
            p.act({"key": "F5"}, 530)
            before = state(d)
            old = digest(screen(out))
            p.act({"key": "F8"}, 530)
            keys(d, "F8", "F5")
            out.hide()
            wait(100)
            self.assertEqual(state(d), before)
            keys(d, "F6")
            wait_for_return()
            self.assertEqual(digest(screen(out)), old)
            self.assertEqual(state(d), before)
            self.assertTrue(d.close())
            wait(100)
            self.assertFalse(out.isVisible())

    def test_new_selection_during_send(self):
        with session(APP, [1120, 720]) as p:
            d = p.editor
            keys(d, "F5")
            QTest.keyClick(d, Qt.Key_4, Qt.ControlModifier)
            wait(180)
            self.card(p, "서도윤", "낮은담 건축사사무소")
            self.assertEqual(state(d)["pick"], 3)
            self.assertIn("서도연 보내기", labels(d))

    def test_composition_and_loss(self):
        with session(APP, [1360, 820]) as p:
            d, out = p.editor, p.output
            p.act({"key": "F3"}, 32)
            p.act({"compose": {"commit": "별", "preedit": "ㄱ"}}, 60)
            saved = state(d)
            self.assertTrue(d.property("inProgress"))
            out.close()
            wait(80)
            keys(d, "F5", "F6")
            wait_for_return()
            self.check_focus(p)
            self.assertTrue(d.property("outputReady"))
            self.card(p, "이현", "모퉁이책방")
            self.assertEqual(state(d), saved)
            self.assertTrue(QGuiApplication.focusObject().inputMethodQuery(Qt.ImEnabled))
            self.assertIn("별", QGuiApplication.focusObject().property("text"))
            if d.property("inProgress"):
                keys(d, "F5")
                wait(100)
                self.assertEqual(state(d), saved)
            finish = QInputMethodEvent("", [])
            finish.setCommitString("길")
            QGuiApplication.sendEvent(d, finish)
            wait(60)
            self.assertTrue(finish.isAccepted())
            keys(d, "F5")
            wait(180)
            self.card(p, "별길", "낮은담 건축사사무소")



class PrivateDesktopTests(unittest.TestCase):
    def test_x11(self):
        from research.xdisplay import prepare
        with tempfile.TemporaryDirectory(dir=ROOT / ".local") as tmp:
            display = prepare(tmp, Path(tmp) / "result", 1120, 720, None, 60)
            assets = [ROOT / p for p in (".local/qt", "lab.py", "research/qt_pair.py", "research/quick.py",
                                        "research/qt_input.py", __file__, APP)]
            cmd = [*display.python_command(assets), "-m", "tests.qt_hankan_output_test", "_private"]
            subprocess.run(cmd, check=True, cwd=ROOT, timeout=155)


if __name__ == "__main__":
    if sys.argv[1:] == ["_private"]:
        assert virtual()
        unittest.main(argv=[sys.argv[0], "WindowTests"])
    else:
        unittest.main()
