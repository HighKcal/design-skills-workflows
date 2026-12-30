"""Replay first-look points and actual single-window visits to the anonymous 0014 apps."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

from lab import ROOT, check
from research.cases.appointments import CALL, Event, adjusted, original
from research.cases.interval import LARGE, choose, record
from research.qt_input import validate

RUN = ROOT / "runs/0014"
PAIRS = ("11", "22", "12", "21", "d1", "d2")


def assignments(role):
    pairs = PAIRS[:2] if role == "r" else PAIRS
    return {f"{role}{pair}-{reader}-{order}" for pair in pairs for reader in "12" for order in "12"}


def validate_sheet(rows, role):
    expected = assignments(role)
    check(len(rows) == len(expected) and {r["id"] for r in rows} == expected, "Missing or repeated visits")
    seen = {}
    for row in rows:
        code, reader, order = row["id"].split("-")
        work = row["work"]
        diagnostic = code[1] == "d"
        check(re.fullmatch("[D]0[12]" if diagnostic else "[AB]0[12]", work), "Check assignment")
        if not diagnostic:
            check(code[1 if work[0] == "A" else 2] == work[-1], "Wrong slot")
        index = (code, reader == order)
        check(seen.setdefault(index, work) == work, "Assignments do not reverse")
        if role == "f":
            check(set(row) == {"id", "work", "xy"}, "Expected one point or null")
            if row["xy"] is not None:
                validate({"click": row["xy"]}, LARGE)
        else:
            check(set(row) == {"id", "work", "steps"}, "Check reviewer actions")
            check(type(row["steps"]) is list and len(row["steps"]) <= (16 if role == "h" else 32),
                  "Check input count")
            for action in row["steps"]:
                check(validate(action, LARGE)[0] != "resize", "Keep assigned size")
    check(all(seen[code, True] != seen[code, False] for code, _ in seen), "Only one work shown")


def classify(events):
    now = Counter(events)
    for tag, expected in [("original", original()), ("shifted", adjusted()), ("called", adjusted() + (CALL,))]:
        if now == Counter(expected):
            return tag
    return "other"


def matches_visit(states, role):
    """Report mismatched intermediate states even when the last one is correct."""
    expected = {
        "f": ["original", "shifted"],
        "h": ["shifted", "called"],
        "r": ["original", "shifted", "called"],
    }[role]
    history = [state for i, state in enumerate(states) if i == 0 or state != states[i - 1]]
    return history == expected


def visit(target, job):
    from research.qt_record import picture

    name, work = job["id"], job["work"]
    side = RUN / ("diagnostic" if work[0] == "D" else "pair/" + work[0])
    source, style, path = choose(side / "out" / work[1:] / "Main.qml", LARGE)
    scene = {"f": 2, "h": 3, "r": 1}[name[0]]
    reference = side / "views" / work[1:] / f"{scene:02}.png"
    position = path.scenes()[scene - 1]
    prepared = path.plan(LARGE)[:position]
    if name[0] == "f":
        if job["xy"] is None:
            print(name, work, "No point")
            return False
        actions = [{"click": job["xy"]}]
    else:
        actions = job["steps"]
    folder = target / name
    record(source, style, LARGE, prepared + actions, folder)
    rows = [json.loads(s) for s in (folder / "steps.jsonl").read_text().splitlines()]
    check(rows[position]["pixels"] == picture(reference, LARGE)["pixels"], "Entry differs from the original")
    states = [classify(Event(**obj) for obj in row["actual"]) for row in rows]
    check(states[:position+1] == [classify(path.expected(i)) for i in range(position+1)],
          "Bookings changed during preparation")
    changes = [(i, state) for i, state in enumerate(states[position:])
               if not i or state != states[position+i-1]]
    print(name, work, len(actions), changes, flush=True)
    return matches_visit(states[position:], name[0])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("role", choices=list("fhr"))
    parser.add_argument("target", type=Path)
    parser.add_argument("--pair", choices=PAIRS)
    args = parser.parse_args()
    sheet = RUN / ("predictions.json" if args.role == "f" else "visits.json")
    data = json.loads(sheet.read_text())
    if args.role != "f":
        check(len(data) == 32 and all(r["id"][0] in "hr" for r in data), "Check h and r visits")
    rows = [job for job in data if job["id"][0] == args.role]
    validate_sheet(rows, args.role)
    chosen = [job for job in rows if not args.pair or job["id"][1:3] == args.pair]
    check(chosen, "No such pair")
    root = args.target.absolute()
    check(ROOT / ".local" in root.parents and root == root.resolve(), "Choose a local output folder")
    root.mkdir(parents=True)
    ok = [visit(root, job) for job in chosen]
    print(args.role, sum(ok), "/", len(ok), "입력별 예약 변화 일치. 예상과 선택 근거는 별도로 확인하세요.")
    if not all(ok):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
