"""Drive an app-local Qt Quick prototype via QTest on an offscreen software window."""

import argparse
import json
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

from PySide6.QtCore import QPoint, Qt, QUrl
from PySide6.QtGui import QGuiApplication
from PySide6.QtQml import QQmlApplicationEngine, qmlEngine
from PySide6.QtQuick import QQuickWindow, QSGRendererInterface
from PySide6.QtTest import QTest

from lab import ROOT, check


def application():
    app = QGuiApplication.instance() or QGuiApplication([])
    check(Path.cwd() == ROOT, "Run in app/")
    return app


def load_engine(source):
    source = Path(source).absolute()
    check(source.is_relative_to(ROOT) and source.resolve() == source and
          source.is_file() and source.suffix == ".qml", "Expected a local QML file")
    engine = QQmlApplicationEngine()
    engine.load(QUrl.fromLocalFile(str(source)))
    roots = engine.rootObjects()
    check(len(roots) == 1 and isinstance(roots[0], QQuickWindow), "Need one root window")
    return engine


@dataclass
class Quick:
    window: QQuickWindow

    def settle(self, ms=100):
        QTest.qWait(ms)
        check(self.window.isExposed(), "Window not exposed")

    def resize(self, width, height):
        check(width > 0 and height > 0, "Invalid size")
        self.window.resize(width, height)
        self.settle()
        return self.window.width(), self.window.height()

    def click(self, x, y):
        check(0 <= x < self.window.width() and 0 <= y < self.window.height(), "Point outside window")
        # In QTest, a null QPoint requests the default (centre) position.
        check((x, y) != (0, 0), "Use a non-null point")
        QTest.mouseClick(self.window, Qt.LeftButton, Qt.NoModifier, QPoint(x, y))
        self.settle()

    def key(self, key, modifiers=Qt.NoModifier):
        QTest.keyClick(self.window, key, modifiers)
        self.settle()

    def grab(self, target=None):
        image = self.window.grabWindow()
        check(not image.isNull() and image.deviceIndependentSize() == self.window.size(),
              "Image and window differ")
        if target is not None:
            target = Path(target).absolute()
            check(target.is_relative_to(ROOT / ".local") and target.resolve() == target
                  and target.suffix == ".png", "Save test images under .local/")
            target.parent.mkdir(parents=True, exist_ok=True)
            check(image.save(str(target), "PNG"), "Cannot save capture")
        return image

    def tree(self):
        """Readable item geometry. Not proof of visibility, hit testing or accessibility."""
        # Wrapping every overlay child as a Python object intermittently crashed
        # on PySide6 6.12.1. Keep traversal in the engine and copy data only.
        engine = qmlEngine(self.window)
        query = engine.evaluate("""(function(win, root) {
            const result = [];
            function visit(item) {
                if (!item.visible || item.opacity <= 0) return;
                const text = typeof item.text === "string" ? item.text : "";
                const focus = item === win.activeFocusItem;
                if (text || item.objectName || focus) {
                    const r = item.mapToItem(null, 0, 0, item.width, item.height);
                    result.push({name: item.objectName, text, enabled: item.enabled,
                                 focus, rect: [r.x, r.y, r.width, r.height]});
                }
                for (const child of item.children) visit(child);
            }
            visit(root);
            return JSON.stringify(result);
        })""")
        # ApplicationWindow.contentItem in QML excludes overlay siblings.
        result = query.call([engine.newQObject(self.window),
                             engine.newQObject(self.window.contentItem())])
        if result.isError():
            raise RuntimeError(result.toString())
        items = json.loads(result.toString())
        for item in items:
            item["rect"] = tuple(round(n, 2) for n in item["rect"])
        return items


@contextmanager
def session(source, width, height):
    app = application()
    check(app.platformName() == "offscreen", "Use bash research/env.sh qt")
    engine = load_engine(source)
    window = engine.rootObjects()[0]
    try:
        window.show()
        window.requestActivate()
        trial = Quick(window)
        trial.resize(width, height)
        check(window.rendererInterface().graphicsApi() == QSGRendererInterface.Software,
              "Expected the Qt Quick software backend")
        yield trial
    finally:
        window.hide()
        engine.deleteLater()
        QTest.qWait(10)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--window", action="store_true")
    parser.add_argument("--size", type=int, nargs=2, default=[360, 720])
    parser.add_argument("--save", type=Path)
    parser.add_argument("--click", type=int, nargs=2, action="append", default=[])
    args = parser.parse_args()
    app = application()
    if args.window:
        check(app.platformName() != "offscreen", "Use a desktop session for qt-window")
        engine = load_engine(args.source)
        engine.rootObjects()[0].show()
        return app.exec()
    with session(args.source, *args.size) as trial:
        for point in args.click:
            trial.click(*point)
        image = trial.grab(args.save)
        print(app.platformName(), "software", image.width(), image.height())
        for node in trial.tree():
            print(node)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
