"""Two visible Qt Quick windows. Keep pixels on the display separate from editor state."""
from contextlib import contextmanager
import hashlib
import os
from pathlib import Path
import re
import subprocess

from PySide6.QtCore import QEvent, QEventLoop, QObject, QPoint, QTimer, Qt, Slot
from PySide6.QtGui import QGuiApplication, QImage, QInputMethodEvent, QWindow
from PySide6.QtQuick import QQuickWindow, QSGRendererInterface
from PySide6.QtTest import QTest

from lab import ROOT, check
from research.quick import application, load_engine

KEYS = {"SPACE": "space", "ENTER": "Return", "ESC": "Escape", "TAB": "Tab",
        "BACKSPACE": "BackSpace", "DELETE": "Delete", "UP": "Up", "DOWN": "Down",
        "HOME": "Home", "END": "End", "LEFT": "Left", "RIGHT": "Right",
        "PAGEUP": "Prior", "PAGEDOWN": "Next"}
KEY = re.compile(r"(?:CTRL\+)?(?:SHIFT\+)?(?:[A-Z0-9]|F[1-9]|F1[012]|" + "|".join(KEYS) + ")")


def wait(ms):
    check(type(ms) is int and 1 <= ms <= 5000, "Expected 1 to 5000 ms")
    loop = QEventLoop()
    timer = QTimer(loop)
    timer.setSingleShot(True)
    timer.timeout.connect(loop.quit)
    timer.start(ms)
    loop.exec()
    check(not timer.isActive(), "The event loop stopped before the timer")


def virtual():
    folder = Path(os.environ.get("PRIVATE_XVFB", ""))
    return (folder.is_relative_to(ROOT / ".local") and folder.resolve() == folder
            and os.environ.get("DISPLAY") == ":99" and (folder / "socket/studio").is_file()
            and (folder / "socket/studio").samefile("/tmp/studio"))


def desktop(exe, *args):
    check(exe in ("xmodmap", "xdotool") and virtual(), "Use the isolated Xvfb launcher")
    return subprocess.check_output(["/usr/bin/" + exe, *map(str, args)],
                                   timeout=4, text=True).strip()


def xkey(parts, symbols):
    # On this Xvfb, sending F8 by name can also depress Alt. Use the unshifted
    # keycode in the private display's own map. Don't change the keymap.
    symbol = KEYS.get(parts[-1], parts[-1].lower() if len(parts[-1]) == 1 else parts[-1])
    codes = re.findall(r"^\s*(\d+)\s+0x\w+\s+\(" + re.escape(symbol) + r"\)", symbols, re.M)
    check(len(codes) == 1, "Expected one base keycode for " + symbol)
    # A single decimal digit means that digit, so X keycode 9 must use Escape.
    base = codes[0]
    if len(base) == 1:
        check(symbol == "Escape", "Ambiguous numeric keysym")
        base = symbol
    keys = [s.lower() for s in parts[:-1]] + [base]
    # Releasing a whole chord by name can lift modifiers before the main key.
    return [token for op, seq in (("keydown", keys), ("keyup", reversed(keys)))
            for k in seq for token in (op, "--delay", "4", k)]


def exposed(win):
    return win.isVisible() and win.isExposed() and win.windowState() != Qt.WindowMinimized


def screen(win):
    """Read existing pixels. QQuickWindow.grabWindow() can produce an extra frame."""
    check(exposed(win), "Window is not exposed")
    display = win.screen()
    if QGuiApplication.platformName() == "offscreen":
        pixels = display.grabWindow(win.winId())
    else:
        check(virtual() and display.geometry().contains(win.geometry()), "Expected private screen")
        pixels = display.grabWindow(0, *win.geometry().getRect())
    check(not pixels.isNull() and pixels.devicePixelRatio() == 1 and pixels.size() == win.size(),
          "Check window, display and pixel ratio")
    return pixels.toImage().convertToFormat(QImage.Format_RGB32)


def digest(image):
    check(not image.isNull() and image.format() == QImage.Format_RGB32, "Expected RGB32 pixels")
    result = hashlib.sha256(f"{image.width()}x{image.height()} RGB32\n".encode("ascii"))
    result.update(image.constBits())
    return result.hexdigest()


class Frames(QObject):
    """Record at most one sample per presentation. Never grab in a render callback."""
    def __init__(self, win):
        super().__init__()
        self.win = win
        self.sent = self.read = 0
        self.records = []
        self.images = {}
        win.frameSwapped.connect(self.count, Qt.DirectConnection)
        win.frameSwapped.connect(self.sample, Qt.QueuedConnection)

    @Slot()
    def count(self):
        self.sent += 1

    @Slot()
    def sample(self):
        self.read += 1
        if self.read != self.sent:
            self.records.append(None)
            return
        try:
            image = screen(self.win)
            value = digest(image)
            if self.read != self.sent or (len(self.images) >= 96 and value not in self.images):
                value = None
            else:
                self.images.setdefault(value, image)
            self.records.append(value)
        except (RuntimeError, OSError, ValueError):
            self.records.append(None)

    def take(self):
        check(self.sent == self.read, "Pending frame notifications")
        records, images = self.records, self.images
        self.records, self.images = [], {}
        return records, images

    def stop(self):
        self.win.frameSwapped.disconnect(self.count)
        self.win.frameSwapped.disconnect(self.sample)


class Windows(QObject):
    """Remember an extra top-level surface even if it disappeared before sampling."""
    def __init__(self, editor, output):
        super().__init__()
        self.windows = (editor, output)
        self.problem = None

    def eventFilter(self, obj, event):
        kind = event.type()
        if kind in (QEvent.Show, QEvent.Expose, QEvent.Hide) and isinstance(obj, QWindow):
            if obj not in self.windows and kind != QEvent.Hide:
                self.problem = "Unexpected extra window during observation"
            if obj in self.windows and kind == QEvent.Hide:
                self.problem = "One of the observed windows was hidden"
        return False


class Pair:
    def __init__(self, editor, output, observe):
        self.editor, self.output = editor, output
        self.fixed = output.size()
        self.x11 = QGuiApplication.platformName() == "xcb"
        self.symbols = desktop("xmodmap", "-pk") if self.x11 else None
        self.watch = Frames(output) if observe else None
        self.windows = Windows(editor, output)

    def check_views(self):
        check(exposed(self.editor) and exposed(self.output), "Expected two exposed windows")
        check(not self.windows.problem, self.windows.problem)
        check(self.output.size() == self.fixed, "Output window changed size")
        check(all(w in (self.editor, self.output) or not exposed(w)
                  for w in QGuiApplication.topLevelWindows()), "Unexpected extra window")
        check(not self.editor.geometry().intersects(self.output.geometry()), "Overlapping windows")
        if self.x11:
            for win in (self.editor, self.output):
                check(win.screen().geometry().contains(win.geometry()), "Clipped X11 window")

    def check_focus(self):
        self.check_views()
        check(QGuiApplication.focusWindow() == self.editor, "The keyboard is not in the editor")
        if self.x11:
            check(int(desktop("xdotool", "getwindowfocus")) == self.editor.winId(),
                  "Unexpected X keyboard target")

    def key(self, chord):
        check(type(chord) is str and KEY.fullmatch(chord), "Unsupported key")
        self.check_focus()
        parts = chord.split("+")
        if self.x11:
            desktop("xdotool", *xkey(parts, self.symbols))
            return
        mods = Qt.NoModifier
        if "CTRL" in parts:
            mods |= Qt.ControlModifier
        if "SHIFT" in parts:
            mods |= Qt.ShiftModifier
        qt = {"ENTER": "Return", "ESC": "Escape", "BACKSPACE": "Backspace",
              "PAGEUP": "PageUp", "PAGEDOWN": "PageDown"}
        key = parts[-1]
        name = qt.get(key, key.capitalize() if key in KEYS else key)
        QTest.keyClick(self.editor, getattr(Qt, "Key_" + name), mods)

    def input(self, value, composing=False):
        check(type(value) is str and len(value) <= 512 and all(c.isprintable() for c in value),
              "Use a short single line of synthetic text")
        self.check_focus()
        focus = QGuiApplication.focusObject()
        check(focus and hasattr(focus, "inputMethodQuery") and
              focus.inputMethodQuery(Qt.ImEnabled), "Focus an input first")
        event = QInputMethodEvent(value if composing else "", [])
        if not composing:
            check(value, "Use preedit with an empty value to cancel composition")
            event.setCommitString(value)
        QGuiApplication.sendEvent(self.editor, event)
        check(event.isAccepted(), "Input event was ignored")

    def point(self, xy, click):
        self.check_views()
        check(type(xy) is list and len(xy) == 2 and all(type(v) is int for v in xy)
              and xy != [0, 0] and 0 <= xy[0] < self.editor.width()
              and 0 <= xy[1] < self.editor.height(), "Use a non-null point inside the editor")
        if self.x11:
            after = ["mousedown", 1, "mouseup", 1] if click else []
            desktop("xdotool", "mousemove", "--window", self.editor.winId(), *xy, *after)
        elif click:
            QTest.mouseClick(self.editor, Qt.LeftButton, Qt.NoModifier, QPoint(*xy))
        else:
            QTest.mouseMove(self.editor, QPoint(*xy))

    def act(self, action, ms=180):
        check(type(action) is dict and len(action) == 1, "One action per step")
        op, arg = next(iter(action.items()))
        if op == "wait":
            wait(arg)
        else:
            if op in ("click", "move"):
                self.point(arg, op == "click")
            elif op == "key":
                self.key(arg)
            elif op in ("text", "preedit"):
                self.input(arg, op == "preedit")
            elif op == "resize":
                size(arg)
                self.editor.resize(*arg)
            else:
                raise ValueError("Unsupported editor action")
            wait(ms)
        self.check_views()
        if op == "resize":
            check(dimensions(self.editor) == arg, "The requested size was not applied")

    def sample(self):
        self.check_views()
        pictures = [screen(win) for win in (self.editor, self.output)]
        report = {"focus": QGuiApplication.focusWindow() == self.editor,
                  "editor": digest(pictures[0]), "output": digest(pictures[1])}
        records, frames = self.watch.take() if self.watch else (None, {})
        report["frames"] = records
        return report, pictures, frames


def size(value):
    check(type(value) is list and len(value) == 2 and all(type(n) is int for n in value)
          and 100 <= value[0] <= 2048 and 100 <= value[1] <= 1080, "Check editor size")


def dimensions(win):
    return [win.width(), win.height()]


@contextmanager
def session(source, editor_size, *, observe=True):
    size(editor_size)
    check(os.environ.get("QT_QPA_PLATFORM") == "offscreen" or
          (os.environ.get("QT_QPA_PLATFORM") == "xcb" and virtual()), "Use the research launcher")
    app = application()
    check(app.platformName() == "offscreen" or (app.platformName() == "xcb" and virtual()),
          "Use only the test displays")
    check(not any(w.isVisible() for w in app.topLevelWindows()), "Use a fresh Qt session")
    engine = load_engine(source)
    root = engine.rootObjects()[0]
    pair = None
    try:
        root.show()
        root.resize(*editor_size)
        wait(160)
        other = [w for w in app.topLevelWindows() if w != root and exposed(w)]
        check(len(other) == 1 and isinstance(other[0], QQuickWindow), "Expected one output window")
        audience = other[0]
        root.setPosition(24, 24)
        audience.setPosition(24, 1140)
        root.requestActivate()
        if app.platformName() == "xcb":
            desktop("xdotool", "windowfocus", "--sync", root.winId())
            desktop("xdotool", "mousemove", 2280, 2280)
        wait(220)
        check(dimensions(root) == editor_size, "Unexpected editor dimensions")
        for win in (root, audience):
            check(win.rendererInterface().graphicsApi() == QSGRendererInterface.Software,
                  "Expected Qt Quick software rendering")
        pair = Pair(root, audience, observe)
        app.installEventFilter(pair.windows)
        pair.check_focus()
        yield pair
    finally:
        if pair:
            app.removeEventFilter(pair.windows)
        if pair and pair.watch:
            pair.watch.stop()
        if pair:
            pair.output.hide()
        root.hide()
        engine.deleteLater()
        QTest.qWait(15)
