"""Recover every judgment from the public anonymous tables, before or after reveal."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

run = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(run / 'frozen/bench'))
from schedule import assignments
from rule import (PAIRS, SIDES, TECH, CHOICES, PANELS, JOBS, WIDTHS, TURNS, ORDERS,
                  use, panel, assess, validate)

values = {"Y": True, "N": False, "?": None}


def labels():
    rows = assignments()
    for pair in PAIRS:
        for side in SIDES:
            rows["t" + pair + side] = dict(pair=pair, side=side)
    return rows


def describe(row):
    return " ".join(row[k] for k in ("pair","width","role","panel","side","order","turn") if k in row)


def decode(key, value):
    if key.startswith("v"):
        if value not in CHOICES:
            raise ValueError("unknown choice " + key)
        return value
    n = dict(n=1, u=2, t=len(TECH))[key[0]]
    if len(value) != n or not set(value).issubset(values):
        raise ValueError("wrong code " + key)
    verdict = [values[c] for c in value]
    return verdict[0] if n == 1 else verdict


def table_line(key, code, reason):
    decode(key, code)
    if not reason.strip() or any(c in reason for c in "|\r\n"):
        raise ValueError("one nonempty line of evidence " + key)
    return f"| {key} | {describe(labels()[key])} | {code} | {reason.strip()} |"


def parse(body):
    expected = labels()
    decisions = {}
    for line in body.splitlines():
        if not re.match(r'^\s*\|?\s*(?:[uvn][0-9]+|t[xy][0-9][AB])\s*\|',line,re.I):
            continue
        cells = [s.strip() for s in line.split("|")]
        if len(cells) != 6 or cells[0] or cells[-1] or not cells[4]:
            raise ValueError("incomplete evidence row " + line[:10])
        _, key, task, code, reason, _ = cells
        if key not in expected or key in decisions:
            raise ValueError("unknown or duplicate " + key)
        if describe(expected[key]) != task:
            raise ValueError("assignment mismatch " + key)
        decisions[key] = decode(key,code)
    missing = expected.keys() - decisions.keys()
    if missing:
        raise ValueError("missing rows " + " ".join(sorted(missing)))
    return decisions


def column(data,task,key):
    p = data.setdefault(task["pair"],{})
    if key.startswith("t"):
        p.setdefault("checks",{})[task["side"]] = dict(zip(TECH,task["value"],strict=True))
    elif key.startswith("n"):
        p.setdefault("notes",{}).setdefault(task["side"],{})[task["role"]] = task["value"]
    else:
        cell = p.setdefault(task["width"],{})
        if key.startswith("u"):
            dst = cell.setdefault(task["role"],{}).setdefault(task["side"],{})
            dst[task["turn"]] = task["value"]
        else:
            dst = cell.setdefault(task["panel"],{}).setdefault(task["turn"],{})
            dst[task["order"]] = task["value"]


def ledger(body):
    decisions = parse(body)
    data = {}
    for key, row in labels().items():
        column(data, {**row,"value":decisions[key]}, key)
    validate(data)
    return data


def fingerprint(data):
    validate(data)
    return sha256(json.dumps(data, sort_keys=True, separators=(",",":")).encode()).hexdigest()


def diagnostics(data):
    first, counts, successes = {}, {}, {}
    for axis in PANELS:
        votes = Counter()
        pairs = []
        for pair in PAIRS:
            for width in WIDTHS:
                cell = data[pair][width][axis]
                picks = [cell[t][o] for t in TURNS for o in ORDERS]
                votes.update(picks)
                pairs.append(picks)
        first[axis] = dict(votes)
        counts[axis] = dict(positions=pairs, **panel(data,axis))
    for s in SIDES:
        totals = {}
        for job, rows in use(data,s).items():
            totals[job] = [sum(r[k] for r in rows) for k in range(4)]
        successes[s] = totals
    return dict(choices=first, cells=counts, live=successes)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--revealed", action="store_true", help="read version order only after reveal")
    args = ap.parse_args()
    doc = run/"review.md"
    data = ledger(doc.read_text())
    print("152 judgments",fingerprint(data))
    print(json.dumps(diagnostics(data),ensure_ascii=False))
    if args.revealed:
        state = json.loads((run/"state.json").read_text())
        if state["stage"] not in ("revealed","closed"):
            raise SystemExit("use only after reveal")
        if state["review"] != sha256(doc.read_bytes()).hexdigest():
            raise SystemExit("review changed")
        side = SIDES[state["order"].index("after")]
        print(side,json.dumps(assess(data,side),ensure_ascii=False))
