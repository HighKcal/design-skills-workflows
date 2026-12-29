"""Reproduce a reviewer's inputs and compare every audience frame with the original visit."""
import argparse
import hashlib
from itertools import product
import json
from pathlib import Path

from lab import ROOT, check
from research.cases.forum_audit import reference
from research.cases.forum_frames import DELAY, SMALL, differences, read_frames
from research.cases.forum_play import CONSOLES, program
from research.compose.run import local
from research.priorities import unique
from research.qt_input import validate
from research.qt_stage import record

VISITS = ROOT / "runs/0012/visits.json"


def work(key):
    side = key[4]
    return side + (key[0] if side == "A" else key[1])


def visits():
    data = json.loads(local(VISITS).read_text(), object_pairs_hook=unique)
    keys = {"".join(t) for t in product("12", "12", "OFR", "AB", "AB")}
    check(set(data["visits"]) == keys and set(data["sources"]) == {"A1", "A2", "B1", "B2"}
          and set(data["sources"].values()) == set(CONSOLES), "Check the four pairings")
    return data


def schedule(key, entry, console):
    # O is a prediction. Only the last action is the reader's. F and R are
    # actual visits and start with a fresh launch.
    kind = key[2]
    ops = entry["actions"]
    check(type(ops) is list and ops, "Missing actions")
    if kind == "O":
        check(len(ops) == 1 and validate(ops[0], SMALL)[0] in ("click", "key"), "Expect one action")
        route, _ = program(console, "2pb4rk", SMALL)
        ops = [step["action"] for step in route[1:-1]] + ops
    else:
        check(kind in ("F", "R"), "Check visit")
        tokens = [validate(a, SMALL)[0] for a in ops]
        check("resize" not in tokens and tokens.count("wait") <= 3 and
              len(ops) - tokens.count("wait") <= (18 if kind == "F" else 26), "Check task budget")
    shown = entry["shown"]
    check(type(shown) is list and len(shown) == len(ops) + 1 and shown[0] == "1", "Check observations")
    plan = []
    for i, action in enumerate([None, *ops]):
        card = shown[i]
        allow = [card] if not i or shown[i-1] == card else [shown[i-1], card]
        plan.append(dict(action=action, card=card, allowed=allow))
    return plan


def replay(source, target, key, x11):
    data = visits()
    check(key in data["visits"], "Choose a listed visit")
    code = hashlib.sha256(local(source).read_bytes()).hexdigest()
    check(code == data["sources"][work(key)], "Choose the original delivery for this visit")
    plan = schedule(key, data["visits"][key], CONSOLES[code])
    record(source, target, SMALL, [row["action"] for row in plan[1:]],
           x11=x11, observe=True, delay=DELAY)
    log = read_frames(target, plan, SMALL, "xcb" if x11 else "offscreen", True)
    check(log[0]["qt"] == "6.12.1", "Check Qt version")
    return differences(plan, log, reference(source))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("visit")
    parser.add_argument("--x11", action="store_true")
    args = parser.parse_args()
    result = replay(args.source, args.target, args.visit, args.x11)
    print(json.dumps(result, ensure_ascii=False))
    if any(v for v in result.values() if isinstance(v, list)):
        raise SystemExit("Check the observations")


if __name__ == "__main__":
    main()
