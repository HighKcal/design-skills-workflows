"""Verify that seeing a complete name after acting cannot distinguish two initial rows."""
import json
from hashlib import sha256

from PySide6.QtCore import QPoint, Qt, qVersion
from PySide6.QtTest import QTest

from research.names.render import HERE, check, rgba
from research.quick import session

def scenario(dest, route, pair, first):
    outside = QPoint(300, 245)
    inside = QPoint(128, 24)
    with session(HERE / "Reveal.qml", 320, 270) as trial:
        window = trial.window
        QTest.mouseMove(window, QPoint(290, 240))
        check(window.setProperty("names", pair), "cannot bind pair")
        trial.settle(40)
        QTest.mouseMove(window, outside)
        check(window.setProperty("route", route), "cannot bind route")
        trial.settle()
        check(window.property("totalHeight") == 96 and window.property("selected") == -1,
              f"unexpected initial {route}-{first}: height={window.property('totalHeight')} "
              f"selected={window.property('selected')}")
        label = f"{route}-{first}"
        before = trial.grab(dest / f"{label}-before.png")
        check(rgba(before.copy(0, 0, 320, 48)) == rgba(before.copy(0, 48, 320, 48)),
              "the two initial rows differ")
        check([n["text"] for n in trial.tree() if n["name"].startswith("name-")] == pair,
              "incorrect source text")
        check(all(n["name"] != "detail" for n in trial.tree()), "detail already exposed")

        if route == "hover":
            QTest.mouseMove(window, inside)
        elif route == "hold":
            QTest.mousePress(window, Qt.LeftButton, Qt.NoModifier, inside)
            trial.settle(80)
            check(rgba(before) == rgba(trial.grab()), "early exposure")
            trial.settle(440)
        elif route == "detail":
            trial.click(inside.x(), inside.y())
        trial.settle()
        after = trial.grab(dest / f"{label}-after.png")
        check(window.property("selected") == 0 and window.property("fits"), "wrong detail state")
        check([n["text"] for n in trial.tree() if n["name"] == "detail"] == [pair[0]],
              "wrong full text")
        check(rgba(before.copy(0, 0, 320, 96)) == rgba(after.copy(0, 0, 320, 96)),
              "the list changed")
        check(rgba(before) != rgba(after), "no visible change")
        if route == "hover":
            QTest.mouseMove(window, outside)
        elif route == "hold":
            QTest.mouseRelease(window, Qt.LeftButton, Qt.NoModifier, inside)
        else:
            trial.click(inside.x(), inside.y())
        trial.settle()
        check(window.property("selected") == -1 and rgba(before) == rgba(trial.grab()),
              "list did not return to the initial state")
        return rgba(before), rgba(after)


def run(dest, names):
    check(qVersion() == "6.12.1", "expected the tested Qt runtime")
    dest.mkdir()
    pair = [names[1], names[4]]
    checks = {}
    for route in ("hover", "hold", "detail"):
        a, b = scenario(dest, route, pair, 2)
        c, d = scenario(dest, route, pair[::-1], 5)
        check(a == c and b != d, "unexpected dependence on list order")
        checks[route] = dict(before=sha256(a).hexdigest(), north=sha256(b).hexdigest(),
                             south=sha256(d).hexdigest())
    check(len({tuple(entry.values()) for entry in checks.values()}) == 1, "route-specific ink")
    (dest / "result.json").write_text(json.dumps(checks, indent=2) + "\n")
    return checks
