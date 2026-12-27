"""Check the Android contact sheet against the six original names and each saved choice."""
import argparse
import json
from pathlib import Path

from lab import ROOT, check
from research.android.run import local

APP = ROOT / "examples/printroom"
FILES = json.loads((ROOT / "research/names/prints.json").read_text())
CUES = ["첫차", "북쪽", "07", "막차", "남쪽", "08"]
SELECTIONS = {
    "roll": [], "empty": [], "lastTrain": [4], "undo": [], "south": [5],
    "three": [4, 5, 6], "canceled": [4, 5, 6], "changed": [1, 4, 6],
    "restored": [1, 4, 6], "wideEdit": [1, 4, 6], "wideRemoved": [4, 6],
    "large": [4, 6], "largeEnd": [4, 6],
}


def verify(folder):
    folder = local(folder)
    check((ROOT / ".local") in folder.parents, "Use a local capture folder")
    frames = {}
    for action in json.loads((APP / "actions.json").read_text()):
        if "shot" not in action:
            continue
        name = action["shot"]
        frame = json.loads(local(folder / (name + ".json")).read_text())
        check(local(folder / (name + ".png")).is_file(), name)
        check(frame["sdk"] == frame["target"] == frame["host"]["minSdk"] == 35, name)
        check(frame["host"]["package"] == "io.github.highkcal.designlab.printroom",
              "Use --resources with the printroom APK")
        frames[name] = frame

    def text(name, visible=False):
        return [v["text"] for v in frames[name]["views"] if v.get("text") and
                (not visible or (v["lastLineInView"] and not v["ellipsis"]))]

    for name, wanted in SELECTIONS.items():
        buttons = [v for v in frames[name]["views"] if v["class"] == "Toggle"]
        check([v["label"].split(", ", 1)[1] for v in buttons] == FILES, name)
        check([i for i, v in enumerate(buttons, 1) if v["selected"]] == wanted, name)
        check(all(v["clickable"] and min(v["rect"][2:]) >= 48 for v in buttons), name)
        enabled = [v["enabled"] for v in frames[name]["views"] if v.get("text") == "선택 확정"]
        check(enabled == [bool(wanted)], name)
        if name.startswith("large"):
            check(abs(frames[name]["fontScale"] - 1.7) < 0.001, name)
            check(len({v["rect"][0] for v in buttons}) == 1, name)
        else:
            check([x for x in text(name, True) if x in CUES] == CUES, name)

    check(text("large", True) != text("largeEnd", True), "No scroll")
    check(FILES[4] in text("fullSouth", True), "Wrong detail")
    check("사진 교체" in text("replace", True), "Replacement not offered")
    check(frames["restored"]["generation"] > frames["changed"]["generation"], "Missing recreation")
    for name in ("sealed", "wideSealed"):
        check([x for x in text(name) if x in FILES] == [FILES[i] for i in (0, 3, 5)], name)
    originals = {x for name in ("allNames", "allNamesEnd") for x in text(name, True) if x in FILES}
    check(originals == set(FILES), "Not all names were visible")
    print(f"{len(frames)} frames, six cues, original names and selection changes verified")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("folder", type=Path)
    verify(cli.parse_args().folder)
