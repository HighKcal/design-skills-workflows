"""Audit the two-window PNGs and observed swaps against reviewed audience cards."""
import hashlib
import json
from pathlib import Path

from lab import check
from research.cases.forum import CHANGES, cards, roster
from research.qt_input import validate
from research.qt_record import PANES, picture

OUTPUT = [960, 540]
SMALL, LARGE = [1120, 720], [1360, 820]
DELAY = 240


def solid_black(width=960, height=540):
    value = hashlib.sha256(f"{width}x{height} RGB32\n".encode("ascii"))
    value.update(b"\x00\x00\x00\xff" * (width * height))
    return value.hexdigest()


def labels():
    names = {None: "black"}
    for i, row in enumerate(roster(), 1):
        names[row[:2]] = str(i)
        if i in CHANGES:
            full = CHANGES[i]
            names[full[0], row[1]] = f"{i}n"
            names[row[0], full[1]] = f"{i}o"
            names[full] = f"{i}+"
    return names


def schedule(route, steps, viewport):
    """One entry per logical step. Preserve the screen expected at every physical input."""
    check(len(route) == len(steps), "Missing logical steps")
    names = labels()
    expected = cards(route)
    table = [dict(action=None, step=0, move="start", card="1", allowed=["1"])]
    ends = [0]
    for index, (token, group) in enumerate(zip(route, steps), 1):
        before, after = (names[v] for v in expected[index - 1:index + 1])
        check(type(group) is list and (group or before == after), "A visible change needs an input")
        for order, action in enumerate(group, 1):
            op, _ = validate(action, viewport)
            check(op != "resize", "Use a fixed editor size for this route")
            card = after if order == len(group) else before
            table.append(dict(action=action, step=index, move=token, card=card,
                              allowed=[before, card] if card != before else [card]))
        ends.append(len(table) - 1)
    return table, ends


def read_frames(folder, plan, viewport, platform, observe, delay=DELAY):
    """Match recorded actions, dimensions, actual PNG content and missing observations."""
    folder = Path(folder).absolute()
    check(folder == folder.resolve(), "Use the original output directory")
    source = folder / "steps.jsonl"
    check(source.resolve() == source, "Check saved run")
    log = [json.loads(line) for line in source.read_text().splitlines()]
    check(len(log) == len(plan), "Truncated route")
    known = set()
    for i, (entry, expected) in enumerate(zip(log, plan)):
        check(entry["step"] == i and entry["action"] == expected["action"], "Unexpected action")
        if i:
            validate(entry["action"], viewport)
        check(entry["size"] == viewport and entry["second"] == OUTPUT, "Unexpected dimensions")
        check(entry["platform"] == platform and entry["delay"] == delay and
              entry["qt"] == log[0]["qt"], "Unexpected conditions")
        for pane in PANES:
            dims = viewport if pane == "editor" else OUTPUT
            check(entry[pane] == picture(folder / f"{i:02}-{pane}.png", dims)["pixels"],
                  "Settled pixels changed")
        frames = entry["frames"]
        check(type(frames) is list if observe else frames is None, "Check observation settings")
        for key in frames or []:
            if key is not None and key not in known:
                check(len(key) == 64 and all(c in "0123456789abcdef" for c in key), "Check digest")
                check(key == picture(folder / f"frame-{key}.png", OUTPUT)["pixels"],
                      "Intermediate pixels changed")
                known.add(key)
    return log


def differences(plan, log, keys):
    """A variation asks for inspection. Equality inherits the limits of the reference image."""
    check(len(plan) == len(log) and log, "Empty or incomplete route")
    check(keys.get("black") == solid_black() and len(set(keys.values())) == len(keys),
          "Cards must be individually distinguished. Check the black frame")
    names = {v: k for k, v in keys.items()}
    result = dict(states=len(plan), swaps=0, missed=[], unobserved=[], focusLost=[],
                  noSwap=[], different=[], intermediate=[], reverted=[])
    previous = None
    for i, (entry, goal) in enumerate(zip(log, plan)):
        check(all(n in keys for n in goal["allowed"]), "Review the reference card first")
        check(entry["action"] == goal["action"], "Unexpected step")
        now = entry["output"]
        if not entry["focus"]:
            result["focusLost"].append(i)
        if now != keys[goal["card"]]:
            result["different"].append([i, goal["card"], names.get(now, now)])
        if entry["frames"] is None:
            result["unobserved"].append(i)
        else:
            if previous and previous != now and (not entry["frames"] or entry["frames"][-1] != now):
                result["noSwap"].append(i)
            allowed = {keys[n] for n in goal["allowed"]}
            arrived = False
            for j, digest in enumerate(entry["frames"]):
                result["swaps"] += 1
                if digest is None:
                    result["missed"].append([i, j])
                elif digest not in allowed:
                    result["intermediate"].append([i, j, names.get(digest, digest)])
                elif digest == keys[goal["card"]]:
                    arrived = True
                elif arrived:
                    result["reverted"].append([i, j])
        previous = now
    return result
