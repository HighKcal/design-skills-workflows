"""Extra identity/undo checks on the four completed forum submissions. No change to 0012."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from itertools import product
import hashlib
import json
from pathlib import Path
import subprocess

from lab import ROOT, check
from research.cases.forum import roster
from research.cases.forum_audit import reference
from research.cases.forum_frames import DELAY, LARGE, SMALL, differences, read_frames
from research.cases.forum_play import click, controls
from research.compose.run import local
from research.qt_input import validate
from research.xdisplay import new_destination

FIELDS = ("name", "organization")
CONTROL = ("write2", "write3", "own-undo", "own-redo")
CROSS = ("undo", "redo", "redo-only", "redo-away")
ROUTES = CONTROL + CROSS + tuple(r + suffix for suffix in ("-via", "-pause") for r in CROSS)
COMMANDS = ("keys", "buttons")


def base_route(route):
    return route.removesuffix("-via").removesuffix("-pause")


def program(console, size, command, field, route):
    """Expected audience per input. Never infer a correct value from the app's own editor."""
    check(size in (SMALL, LARGE) and field in FIELDS, "Unknown editor or field")
    check(command in COMMANDS and route in ROUTES, "Unknown path")
    places = console.small if size == SMALL else console.large
    people = roster()
    column = FIELDS.index(field)
    check(len({p[column] for p in people[1:4]}) == 3, "Use three distinct starting values")
    plan = [dict(action=None, card="1", allowed=["1"])]
    undo, redo = {"key": "CTRL+Z"}, {"key": "CTRL+SHIFT+Z"}

    def add(action, card=None):
        validate(action, size)
        before = plan[-1]["card"]
        plan.append(dict(action=action, card=card or before,
                         allowed=[before, card] if card and card != before else [before]))

    def choose(n):
        add({"key": f"CTRL+{n}"} if command == "keys" else click(places.rows[n - 1]))

    def write(n):
        add({"key": "CTRL+A"})
        add({"text": people[n - 1][column]})

    def send(card):
        add({"key": console.send} if command == "keys" else click(places.take), card)

    box = click(getattr(places, field))
    goal = "4"
    if route in CONTROL:
        choose(4)
        add(box)
        write(2 if route == "write2" else 3)
        if route in ("own-undo", "own-redo"):
            add(undo)
            if route == "own-redo":
                add(redo)
        if route != "own-undo":
            goal = field + ("2" if route == "write2" else "3")
    else:
        op = base_route(route)
        if op in ("redo-only", "redo-away"):
            # Commit the shared value on 04, so a single change and undo on 02 suffices.
            goal = field + "2"
            choose(4)
            add(box)
            write(2)
            send(goal)
            if op == "redo-away":
                # With 04 still on air, the desk can legitimately show 02 or 03 queued next.
                choose(1)
                send("1")
        choose(2)
        add(box)
        if op in ("undo", "redo"):
            write(4)
        if op != "undo":
            write(3)
            add(undo)
        if route.endswith("-via"):
            choose(3)
        elif route.endswith("-pause"):
            add({"wait": DELAY})
        choose(4)
        add(box)
        add(undo if op == "undo" else redo)

    send(goal)
    choose(1)
    send("1")
    choose(4)
    send(goal)
    return plan


def conditions():
    return product(("offscreen", "xcb"), (SMALL, LARGE), COMMANDS, FIELDS, ROUTES)


def destination(target, backend, size, command, field, route):
    return target / backend / str(size[0]) / command / field / route


def source_id(source):
    return hashlib.sha256(local(source).read_bytes()).hexdigest()


def verified(source, target):
    """Require one complete recording of this delivery for every expected condition."""
    manifest = target / "runs.jsonl"
    check(local(manifest).is_file(), "Missing process log")
    expected = {str(destination(target, *args).relative_to(target)) for args in conditions()}
    digest = source_id(source)
    for line in manifest.read_text().splitlines():
        row = json.loads(line)
        check(row["path"] in expected, "Unexpected or repeated recording")
        expected.remove(row["path"])
        check(row.get("source") == digest, "Check delivery fingerprint at capture")
        check(type(row["status"]) is int and row["status"] == 0, "Recording process failed")
        check(row["stderr"] == "", "Review recording diagnostics")
    check(not expected, "Missing recordings")


def capture(source, target, console, backend, size, command, field, route):
    path = destination(target, backend, size, command, field, route)
    plan = program(console, size, command, field, route)
    actions = path.with_suffix(".json")
    actions.parent.mkdir(parents=True, exist_ok=True)
    with actions.open("x") as out:
        json.dump([s["action"] for s in plan[1:]], out, ensure_ascii=False)
    args = ["bash", "research/env.sh", "qt", "-m", "research.qt_stage", str(source),
            str(path), "--actions", str(actions), "--size", *map(str, size), "--delay", str(DELAY)]
    if backend == "xcb":
        args.append("--x11")
    digest = source_id(source)
    check(controls(source) == console, "Delivery changed before capture")
    process = subprocess.run(args, cwd=ROOT, text=True, capture_output=True, timeout=180)
    check(source_id(source) == digest, "Delivery changed during capture")
    return dict(path=str(path.relative_to(target)), source=digest, status=process.returncode,
                stderr=process.stderr)


def record(source, target, workers):
    console = controls(source)
    check(1 <= workers <= 4, "Choose 1 to 4 processes")
    target = new_destination(target)
    target.mkdir(parents=True)
    errors = []
    with (target / "runs.jsonl").open("x") as out, ThreadPoolExecutor(workers) as pool:
        jobs = [pool.submit(capture, source, target, console, *args) for args in conditions()]
        for job in jobs:
            row = job.result()
            print(json.dumps(row, ensure_ascii=False), file=out, flush=True)
            if row["status"]:
                errors.append(row["path"])
    check(not errors, "Review failed runs in runs.jsonl " + ", ".join(errors))
    verified(source, target)


def images(source):
    keys = reference(source)
    digest = source_id(source)
    variants = json.loads(Path(__file__).with_name("forum_history_cards.json").read_text())[digest]
    check(set(variants) == {field + n for field in FIELDS for n in "23"}, "Check edited cards")
    return {**keys, **variants}


def inherited(plan, field, route):
    """Counterexample. Only the sends of 04 after the history key carry the other value."""
    check(base_route(route) in CROSS and field in FIELDS, "Check history key")
    card = field + ("2" if base_route(route) == "undo" else "3")
    result = []
    before = "1"
    for i, step in enumerate(plan):
        after = card if i - len(plan) in (-5, -4, -1) else step["card"]
        allowed = [before, after] if before != after else [after]
        result.append(dict(step, card=after, allowed=allowed))
        before = after
    return result


def issues(report):
    return {key: v for key, v in report.items() if isinstance(v, list) and v}


def classify(plan, log, keys, field, route):
    """Count inheritance only when the whole run matches the alternate, including recall."""
    check(all(type(row["focus"]) is bool for row in log), "Check focus flags")
    expected = differences(plan, log, keys)
    if not issues(expected):
        return "control" if route in CONTROL else "retained", expected
    if route not in CONTROL:
        alternate = differences(inherited(plan, field, route), log, keys)
        if not issues(alternate):
            return "inherited", expected
    return "inspect", expected


def pairing(direct, via):
    """Match all the actions except the extra visit and compare both panes around the key."""
    check(len(via) == len(direct) + 1 and len(direct) >= 8, "Check pair length")
    short, long = ([row["action"] for row in log] for log in (direct, via))
    check(short == long[:-9] + long[-8:] and short[-6] in (
        {"key": "CTRL+Z"}, {"key": "CTRL+SHIFT+Z"}), "Check the extra visit and history key")
    return {stage: [pane for pane in ("editor", "output") if direct[i][pane] != via[i][pane]]
            for i, stage in ((-7, "before"), (-6, "after"), (-5, "sent"), (-1, "recalled"))}


def audit(source, target):
    console, keys, target = controls(source), images(source), local(target)
    verified(source, target)
    totals, paths, pairs, pending, problems = Counter(), {}, {}, {}, {}
    for backend, size, command, field, route in conditions():
        folder = destination(target, backend, size, command, field, route)
        name = str(folder.relative_to(target))
        plan = program(console, size, command, field, route)
        log = read_frames(folder, plan, size, backend, True)
        check(log[0]["qt"] == "6.12.1", "Check Qt version")
        result, report = classify(plan, log, keys, field, route)
        paths[name] = result
        if result == "inspect":
            problems[name] = issues(report)
        totals.update({result: 1, "states": report["states"], "swaps": report["swaps"]})
        if route in CROSS:
            pending[name] = log
        elif route.endswith("-via"):
            pairs[name] = pairing(pending[name.removesuffix("-via")], log)
        elif route.endswith("-pause"):
            pairs[name] = pairing(pending.pop(name.removesuffix("-pause")), log)
    check(not pending, "Missing matched run")
    return dict(totals=totals, paths=paths, unequal=pairs, inspect=problems)


def disposition(report):
    if report["inspect"]:
        return "Review unclassified recordings, including any failed controls"
    if report["totals"].get("inherited"):
        return "04 displayed the other value on both sends. Check paired panes"
    if any(any(stages.values()) for stages in report["unequal"].values()):
        return "Review pane differences, including editor-only changes"
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=("record", "audit"))
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--workers", type=int, default=1)
    args = parser.parse_args()
    if args.operation == "record":
        record(args.source, args.target, args.workers)
        print(args.target / "runs.jsonl")
        return
    report = audit(args.source, args.target)
    print(json.dumps(report, ensure_ascii=False))
    message = disposition(report)
    if message:
        raise SystemExit(message)


if __name__ == "__main__":
    main()
