"""Probe one label in a disposable offscreen scene. Never use this instance for an input test."""
import json

from PIL import Image, ImageChops
from PySide6.QtGui import QGuiApplication
from PySide6.QtQml import qmlEngine
from PySide6.QtQuick import QSGRendererInterface

from lab import check
from research.qt_pair import digest, screen, wait


# Preserve item paths even when a label disappears. Keep visual children in QML.
INSPECT = """(function(win, root, operation) {
    const op = JSON.parse(operation);
    if (op.path) {
        let item = root;
        for (const index of op.path)
            item = item.children[index];
        if (item.text !== op.expected) throw new Error("Label moved");
        if (op.text === null) item.opacity = op.opacity;
        else item.text = op.text;
        return JSON.stringify([item.text, item.opacity]);
    }
    const labels = [];
    function visit(item, path, shown) {
        const visible = !!(shown && item.visible && item.opacity > 0);
        if (typeof item.text === "string" && typeof item.truncated === "boolean") {
            const r = item.mapToItem(null, 0, 0, item.width, item.height);
            labels.push({path, text: item.text, shown: visible, opacity: item.opacity,
                         rect: [r.x, r.y, r.width, r.height], truncated: item.truncated,
                         painted: [item.paintedWidth, item.paintedHeight]});
        }
        for (let i = 0; i < item.children.length; ++i)
            visit(item.children[i], path.concat(i), visible);
    }
    visit(root, [], true);
    return JSON.stringify(labels);
})"""


def query(win, **operation):
    check(QGuiApplication.platformName() == "offscreen" and
          win.rendererInterface().graphicsApi() == QSGRendererInterface.Software,
          "Use a disposable Qt software window")
    engine = qmlEngine(win)
    fn = engine.evaluate(INSPECT)
    result = fn.call([engine.newQObject(win), engine.newQObject(win.contentItem()),
                      engine.toScriptValue(json.dumps(operation))])
    check(not result.isError(), result.toString())
    return json.loads(result.toString())


def pixels(image):
    return Image.frombytes("RGBA", (image.width(), image.height()), bytes(image.constBits()),
                           "raw", "BGRA").convert("RGB")


def changed(a, b):
    check(a.size() == b.size(), "Window resized")
    diff = ImageChops.difference(pixels(a), pixels(b))
    r, g, blue = diff.split()
    count = diff.width * diff.height - ImageChops.lighter(ImageChops.lighter(r, g), blue).histogram()[0]
    return {"pixels": count, "bounds": diff.getbbox()}


def geometry(rows):
    return [(label["path"], label["rect"]) for label in rows]


def probe(win, text, *, path=None, substitute=None, expected=None, ms=100):
    """Change opacity or text once. Restoring a value does not restore a QML binding."""
    check(isinstance(text, str) and text and (substitute is None or
          isinstance(substitute, str) and substitute != text), "Choose a text and one intervention")
    before = screen(win)
    rows = query(win)
    matches = [row for row in rows if row["shown"] and row["text"] == text
               and (path is None or row["path"] == path)]
    check(len(matches) == 1, "Select one visible text candidate by its current item path")
    item = matches[0]
    wait(ms)
    base = digest(before)
    check(before == screen(win) and rows == query(win), "Scene was not stable")
    check(expected is None or expected == base, "Reference scene differs")

    try:
        query(win, path=item["path"], expected=text, text=substitute, opacity=0)
        wait(ms)
        altered = screen(win)
        other = query(win)
        wait(ms)
        check(altered == screen(win) and other == query(win), "Scene changed during the probe")
    finally:
        query(win, path=item["path"], expected=text if substitute is None else substitute,
              text=None if substitute is None else text, opacity=item["opacity"])
        wait(ms)
    check(before == screen(win) and rows == query(win), "Probe did not return to the same pixels")
    return dict(label=item, original=base, intervention="opacity" if substitute is None else "text",
                sameGeometry=geometry(rows) == geometry(other), **changed(before, altered))


def replay(source, folder, step, pane, text, *, path=None, substitute=None):
    """Match a previous offscreen input run. Always discard the altered Qt session."""
    from PySide6.QtCore import qVersion
    from research.qt_pair import dimensions, session
    from research.qt_record import PANES, picture
    from research.compose.run import LOCAL, local

    folder = local(folder)
    check(LOCAL in folder.parents and pane in PANES and type(step) is int and step >= 0,
          "Check reference capture, pane and step")
    steps = [json.loads(line) for line in local(folder / "steps.jsonl").read_text().splitlines()]
    check(len(steps) > step, "Missing reference step")
    reference = steps[step]
    dims = reference["size" if pane == "editor" else "second"]
    image = folder / f"{step:02}-{pane}.png"
    check(picture(image, dims)["pixels"] == reference[pane], "Check reference screenshot")
    with session(source, steps[0]["size"], observe=False) as trial:
        for i, row in enumerate(steps[:step+1]):
            check(row["step"] == i and row["platform"] == "offscreen" and row["qt"] == qVersion(),
                  "Check Qt version, backend and sequence")
            if i:
                trial.act(row["action"], row["delay"])
            else:
                check(row["action"] is None, "Start from a fresh launch")
            check(dimensions(trial.editor) == row["size"] and dimensions(trial.output) == row["second"]
                  and digest(screen(trial.output)) == row["output"], "Audience frame did not match")
        return probe(getattr(trial, pane), text, path=path, substitute=substitute, expected=reference[pane])


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source")
    parser.add_argument("folder")
    parser.add_argument("step", type=int)
    parser.add_argument("pane", choices=("editor", "output"))
    parser.add_argument("text")
    parser.add_argument("--path", type=int, nargs="+")
    parser.add_argument("--substitute")
    args = vars(parser.parse_args())
    print(json.dumps(replay(**args), ensure_ascii=False))


if __name__ == "__main__":
    main()
