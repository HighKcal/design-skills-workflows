"""Replay 0009. Verify the trace; never infer correct pictures or preferences from hashes."""
import argparse
from dataclasses import dataclass
from hashlib import sha256
from itertools import combinations
import json
from pathlib import Path

from PIL import Image

from lab import ROOT, check, signature
from research.android.run import local, run

SIZES = {360: (360, 640), 412: (412, 892)}
PLATES = (
    ("bath", "fish", "right"), ("bath", "fish", "left"),
    ("bath", "moon", "left"), ("bath", "moon", "right"),
    ("bridge", "moon", "right"), ("bridge", "moon", "left"),
    ("bridge", "fish", "left"), ("bridge", "fish", "right"),
)
CIRCUIT = (0, 1, 0, 3, 0, 7, 4, 3, 2, 1, 2, 3, 4, 5, 2, 5, 4, 7, 6, 1, 6, 5, 6, 7, 0)
VIEWS = ((360, "e0"), (360, "p5"), (360, "e5"),
         (360, "p6"), (412, "e3"), (412, "p4"))
PAPER = (0, 3, 5, 6)
ROUTES = ("cycle", "edges", "sizes")
NAMES = {"bath": "목욕탕 문 닫을 즈음", "bridge": "막차가 건너간 자리",
         "fish": "옥상 붕어", "moon": "배달 가는 달", "left": "왼쪽", "right": "오른쪽"}


@dataclass(frozen=True)
class Frame:
    name: str
    width: int
    generation: int
    index: int
    mode: str


def change(old, new):
    check(old in range(8) and new in range(8), "Unknown plate combination")
    diff = [b for a, b in zip(PLATES[old], PLATES[new]) if a != b]
    check(len(diff) == 1, "Change exactly one plate or the direction")
    return diff[0]


def gesture(value, size):
    """Allow a point or a sequence of physical gestures, including scrolling to a target."""
    if isinstance(value, list) and len(value) == 2 and all(type(x) is int for x in value):
        value = [{"tap": value}]
    check(isinstance(value, list), "Expected a gesture list")
    for step in value:
        check(isinstance(step, dict) and len(step) == 1, "Expected one operation")
        operation, args = next(iter(step.items()))
        if operation == "wait":
            check(type(args) is int and 0 <= args <= 60000, "Wait out of range")
        else:
            check(operation in ("tap", "swipe") and isinstance(args, list)
                  and len(args) == (2 if operation == "tap" else 4)
                  and all(type(x) is int and 0 <= x < size[i % 2] for i, x in enumerate(args)),
                  "Gesture outside viewport or unknown action")
    return value


def box(view, mode, size):
    region = view[mode + "Paper"]
    check(isinstance(region, list) and len(region) == 4 and all(type(n) is int for n in region),
          "Expected four paper coordinates")
    x, y, r, b = region
    check(0 <= x < r <= size[0] and 0 <= y < b <= size[1], "Paper outside viewport")
    return tuple(region)


def paper_view(screen, region):
    """Use a neutral backing so firstlook can keep both native-size prints on equal canvases."""
    check(screen.size == SIZES[360], "Expected the smaller phone")
    rect = box({"editPaper": list(region)}, "edit", screen.size)
    piece = screen.crop(rect).convert("RGBA")
    mat = Image.new("RGBA", (360, 260), (190, 190, 190, 255))
    check(piece.height <= mat.height and piece.getextrema()[3][0] == 255, "Check paper bounds")
    x, y = (mat.width - piece.width) // 2, (mat.height - piece.height) // 2
    mat.paste(piece, (x, y))
    return mat


def scenario(layouts, width, route):
    """Record intended states. Gesture adapters encode no saved state or frame commands."""
    check(width in SIZES and route in ROUTES, "Unknown phone or route")
    actions, frames = [], []
    generation = index = 0
    mode = "edit"
    other, = (w for w in SIZES if w != width)

    def act(key):
        layout = layouts[str(width)]
        steps = gesture(layout.get(f"{index}:{key}", layout.get(key)), SIZES[width])
        if key not in ("present", "edit"):
            check(any("tap" in x or "swipe" in x for x in steps), "Missing gesture")
        actions.extend(steps)

    def pick(target):
        nonlocal index
        check(mode == "edit", "First return to editing")
        act(change(index, target))
        index = target

    def handoff():
        nonlocal mode
        act("present")
        mode = "print"

    def edit():
        nonlocal mode
        act("edit")
        mode = "edit"

    def capture(name):
        pause = layouts[str(width)].get("settle", 0)
        if pause:
            actions.extend(gesture([{"wait": pause}], SIZES[width]))
        frames.append(Frame(name, width, generation, index, mode))
        actions.append({"shot": name})

    def recreate(name, target=None):
        nonlocal width, generation
        if target is None:
            actions.append({"recreate": True})
        else:
            width = target
            actions.append({"resize": list(SIZES[width])})
        generation += 1
        capture(name)

    if route == "cycle":
        for n in range(8):
            if n:
                pick(n)
            capture(f"e{n}")
            if n == 4:
                recreate("restoredEdit")
            handoff()
            capture(f"p{n}")
            if n == 5:
                recreate("restoredPrint")
            edit()
            capture(f"back{n}")
        pick(0)
        capture("wrapped")
        for n in (1, 2, 5, 6):
            pick(n)
        handoff()
        capture("last")
        act("reset")
        mode, index = "edit", 0
        capture("next")
        handoff()
        capture("nextPrint")
    elif route == "edges":
        capture("step00")
        for step, n in enumerate(CIRCUIT[1:], 1):
            pick(n)
            capture(f"step{step:02}")
    else:
        start = width
        for n in (3, 4):
            pick(n)
        capture("editStart")
        recreate("editOther", other)
        recreate("editAgain", start)
        pick(5)
        handoff()
        capture("printStart")
        recreate("printOther", other)
        recreate("printAgain", start)
        edit()
        pick(6)
        handoff()
        capture("changed")
    return actions, frames


def labels(nodes, rect, frame):
    """Check claims in view metadata, even when custom drawing can disagree with them."""
    x, y, r, b = rect
    descriptions, marks = [], []
    for node in nodes:
        if not node["intersects"]:
            continue
        left, top, width, height = node["rect"]
        if left <= x and top <= y and left + width >= r and top + height >= b:
            descriptions.append(node.get("label", ""))
        if frame.mode == "print":
            marks.append(node.get("text", ""))
        elif node["selected"]:
            marks.append(node.get("text") or node.get("label", ""))

    def same(parts):
        text = " ".join(parts)
        found = {key for key, name in NAMES.items() if name in text}
        return found == set(PLATES[frame.index])

    return same(descriptions), same(marks)


def inspect(folder, layouts, frames):
    """Only validate the environment. Image identities below prompt a visual check."""
    names = {f.name for f in frames}
    check(len(names) == len(frames) and {p.stem for p in folder.glob("*.json")} == names
          and {p.stem for p in folder.glob("*.png")} == names, "Missing or extra capture")
    proof = {}
    for f in frames:
        size = SIZES[f.width]
        data = json.loads((folder / (f.name + ".json")).read_text())
        host = data["host"]
        check((data["width"], data["height"]) == size and data["generation"] == f.generation
              and data["sdk"] == data["target"] == 35 and data["fontScale"] == 1
              and not host["archiveContent"] and host["startUptimeMs"] >= 15000
              and host["package"] == "studio.app" and host["theme"] == 16974401
              and host["minSdk"] == 24, f"Unexpected environment • {f.name}")
        rect = box(layouts[str(f.width)], f.mode, size)
        with Image.open(folder / (f.name + ".png")) as im:
            check(im.size == size and im.format == "PNG", f"Image size or format • {f.name}")
            pixels = im.convert("RGBA")
            paper = pixels.crop(rect)
            proof[f.name] = {
                "screen": sha256(pixels.tobytes()).hexdigest(),
                "paper": sha256(paper.tobytes()).hexdigest(),
                "shape": paper.size,
                "claims": labels(data["views"], rect, f),
                "draws": host["preDraws"],
                "bars": host.get("rootSystemBars"),
                "opaque": pixels.getextrema()[3][0] == 255,
            }
    return proof


def contrasts(cases):
    """Compare every return with the direct reference for its size, mode and combination."""
    baseline = {}
    differences = {key: [] for key in ("paper", "screen", "noPreDraw", "transparent", "duplicates",
                                        "handoffPaper", "checkDescription", "checkText")}
    for (width, route), (frames, proof) in cases.items():
        if route == "cycle":
            for mode, letter in (("edit", "e"), ("print", "p")):
                for i in range(8):
                    baseline[width, mode, i] = proof[letter + str(i)]
                for i, j in combinations(range(8), 2):
                    if proof[letter + str(i)]["paper"] == proof[letter + str(j)]["paper"]:
                        differences["duplicates"].append((width, mode, i, j))
            for i in range(8):
                editor = baseline[width, "edit", i]
                shown = baseline[width, "print", i]
                if editor["shape"] != shown["shape"] or editor["paper"] != shown["paper"]:
                    differences["handoffPaper"].append((width, i))
    for (width, route), (frames, proof) in cases.items():
        previous = None
        for f in frames:
            record = proof[f.name]
            reference = baseline[f.width, f.mode, f.index]
            loc = (width, route, f.name, f.mode, f.index)
            for part in ("paper", "screen"):
                if record[part] != reference[part]:
                    differences[part].append(loc)
            for key, same in zip(("checkDescription", "checkText"), record["claims"], strict=True):
                if not same:
                    differences[key].append(loc)
            if not record["opaque"]:
                differences["transparent"].append(loc)
            if previous is not None and previous.generation == f.generation:
                prior = proof[previous.name]
                if record["draws"] == prior["draws"] and record["screen"] != prior["screen"]:
                    differences["noPreDraw"].append(loc)
            previous = f
    return differences


def exercise(source, layout, dest, resources, *, verify_only=False, cards=None):
    layouts = json.loads(local(layout).read_text())
    dest = local(dest)
    check((ROOT / ".local") in dest.parents, "Use an app-local scratch folder")
    record = local(dest / "replay.json")
    check(record.is_file() if verify_only else not dest.exists(), "Check replay directory")
    inputs = {"source": source, "layout": layout, "resources": resources,
              "probe": "research/android/Probe.java", "runner": "research/android/run.py"}
    stamps = {k: sha256(local(v).read_bytes()).hexdigest() for k, v in inputs.items()}
    cases = {}
    for width, size in SIZES.items():
        for route in ROUTES:
            actions, frames = scenario(layouts, width, route)
            folder = local(dest / str(width) / route)
            if not verify_only:
                run(source, folder, *size, actions=actions, resources=resources)
            stamps[f"{width}/{route}"] = [actions, signature(folder)]
            cases[width, route] = frames, inspect(folder, layouts, frames)
    if verify_only:
        check(stamps == json.loads(record.read_text()), "Inputs, actions or results changed")
    else:
        with record.open("x") as saved:
            json.dump(stamps, saved, indent=2)
            saved.write("\n")
    if cards is not None:
        cards = local(cards)
        check((ROOT / ".local") in cards.parents and not cards.exists(), "Use a new .local/ folder")
        cards.mkdir(parents=True)
        for n, index in enumerate(PAPER, 1):
            with Image.open(dest / "360" / "cycle" / f"e{index}.png") as screen:
                mat = paper_view(screen, layouts["360"]["editPaper"])
                mat.save(cards / f"{n:02}.png")
    counts = sum(len(frames) for frames, _ in cases.values())
    print(f"{counts} frames • compare pictures, names and handoff manually")
    print(json.dumps(contrasts(cases), ensure_ascii=False))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("layout", type=Path)
    cli.add_argument("dest", type=Path)
    cli.add_argument("--resources", type=Path, required=True)
    cli.add_argument("--verify-only", action="store_true")
    cli.add_argument("--cards", type=Path, help="Extract four prints for anonymous reading")
    args = cli.parse_args()
    exercise(args.source, args.layout, args.dest, args.resources, verify_only=args.verify_only,
             cards=args.cards)
