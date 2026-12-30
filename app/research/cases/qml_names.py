"""Contrast QML name warnings with the actual rows and a two-click day change."""

import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from PySide6.QtCore import QLibraryInfo, qInstallMessageHandler, qVersion

from lab import ROOT, check
from research.quick import application, session


def agenda(panel="agenda", member="rowY", *, method=False):
    if method:
        definition = f"function {member}(i) {{ return 30 + i * 58 }}"
        position = f"{panel}.{member}(index)"
    else:
        definition = f"readonly property int {member}: 58"
        position = f"30 + {panel}.{member} * index"
    return f"""import QtQuick
Window {{
    visible: true; width: 320; height: 200
    Item {{
        id: {panel}
        {definition}
        Repeater {{
            model: 3
            delegate: Text {{
                required property int index
                x: 18; y: {position}
                text: (6 + index) + "일   " + (10 + index) + "시"
                font.pixelSize: 21
            }}
        }}
    }}
}}
"""


LESSON = """import QtQuick
Window {
    visible: true; width: 320; height: 200
    Item { id: reading }
    Item {
        id: timeline
        readonly property int reading: 840
        readonly property real startAt: Math.min(840, reading)
        Text { x: 18; y: timeline.startAt / 14; text: "14:00 – 15:00" }
    }
}
"""

DAY = """import QtQuick
import QtQuick.Controls
Window {
    id: book
    visible: true; width: 320; height: 200
    property int page: 0
    readonly property int monday: 1
    readonly property bool onMonday: page === monday
    Button {
        anchors.fill: parent
        text: book.page + " / " + book.onMonday
        onClicked: book.page = 1 - book.page
    }
}
"""


def positions(q):
    return [row["rect"][1] for row in q.tree() if row["text"]]


def clicks(q):
    result = []
    for step in range(3):
        if step:
            q.click(160, 100)
        check(q.window.property("page") == step % 2, "Button did not change page")
        result.append(next(row["text"] for row in q.tree() if row["text"]))
    return result


def samples():
    for name, source in (
        ("property-left", agenda(member="left")),
        ("function-top", agenda(member="top", method=True)),
        ("id-left", agenda(panel="left")),
        ("step", agenda()),
        ("method", agenda(method=True)),
        ("reading", LESSON),
        ("qualified", LESSON.replace("840, reading", "840, timeline.reading")),
    ):
        yield name, source, positions
        yield name + "-bound", "pragma ComponentBehavior: Bound\n" + source, positions
    yield "onMonday", DAY, clicks
    yield "isMonday", DAY.replace("onMonday", "isMonday"), clicks
    yield "dayIndex", DAY.replace("monday", "dayIndex"), clicks


def observe(path, measurement):
    messages = []
    previous = qInstallMessageHandler(lambda kind, context, msg: messages.append(msg))
    try:
        with session(path, 320, 200) as q:
            result = measurement(q)
    except ValueError:
        if not any("Cannot override FINAL property" in msg for msg in messages):
            raise
        result = "Cannot override FINAL property"
    finally:
        qInstallMessageHandler(previous)
    return result, len(messages)


def main():
    app = application()
    print("Qt", qVersion(), app.platformName())
    lint = [ROOT / ".local/qt/PySide6/qmllint", "--ignore-settings", "--bare",
            "-I", QLibraryInfo.path(QLibraryInfo.QmlImportsPath), "--json", "-"]
    print("case | measurement | Qt messages | lint exit | lint success | diagnostics")
    with TemporaryDirectory(dir=ROOT / ".local") as directory:
        for name, source, measure in samples():
            path = Path(directory) / "Main.qml"
            path.write_text(source)
            proc = subprocess.run([*lint, path], capture_output=True)
            report, = json.loads(proc.stdout)["files"]
            ids = sorted({entry["id"] for entry in report["warnings"]})
            result, count = observe(path, measure)
            print(name, result, count, proc.returncode, report["success"], *ids, sep=" | ")


if __name__ == "__main__":
    main()
