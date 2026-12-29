"""Apply the same evidence rules to A and B before revealing the orders."""
from collections import Counter
from itertools import product

from schedule import assignments, CELLS, ORDERS, PAIRS, PANELS, SIDES, TURNS, WIDTHS

CHECKS = ("content", "change", "receipt", "keys", "return", "access")
EVIDENCE = ("ok", "wrong", "short", "unknown")
LABELS = ("왼쪽", "오른쪽", "동일", "동률", "둘다미흡", "보류")
ROWS = assignments()


def require(condition, why):
    if not condition:
        raise ValueError(why)


def exact(obj, want):
    require(type(obj) is dict and set(obj) == set(want), f"expected {tuple(want)}")


def fact(v):
    require(type(v) is bool or v is None, "true, false or null")


def validate(records, checks):
    exact(records, ROWS)
    for name, v in records.items():
        if name.startswith("n"):
            fact(v)
        else:
            require(type(v) is list and len(v) == 2, name)
            if name.startswith("u"):
                for step in v:
                    fact(step)
            else:
                require(v[0] in LABELS and v[1] in EVIDENCE, name)
    exact(checks, PAIRS)
    for pair in checks.values():
        exact(pair, SIDES)
        for side in pair.values():
            exact(side, CHECKS)
            for value in side.values():
                fact(value)


def supports(values):
    """Positive evidence in both tasks, both widths and at least three builds."""
    v = tuple(values)
    require(len(v) == 8 and all(type(a) is int and -1 <= a <= 1 for a in v), "eight signs")
    task_width = [(v[i], v[i+2]) for i in (0, 1, 4, 5)]
    return (sum(v) >= 4 and min(sum(v[:4]), sum(v[4:])) > 0
            and min(sum(v[::2]), sum(v[1::2])) > 0
            and sum(v[j] + v[j+1] > 0 for j in range(0, 8, 2)) >= 3
            and all(sum(c) >= 0 for c in task_width)
            and (1, 1) in task_width[:2] and (1, 1) in task_width[2:])


def ballot(value, order):
    choice, evidence = value
    if evidence != "ok":
        return evidence
    if choice in LABELS[:2]:
        return order[LABELS.index(choice)]
    return choice


def comparison(votes):
    """Two opposite orders in the same turn."""
    a, b = (votes[o] for o in ORDERS)
    if a == b:
        return a
    if {a, b} == set(SIDES):
        return "both-left" if a == "A" else "both-right"
    return "split"


def panel(records, scene):
    votes = {(r["pair"], r["width"], r["turn"], r["order"]): ballot(records[k], r["order"])
             for k, r in ROWS.items() if r.get("panel") == scene}
    cells, orders, signals, weak = [], [], [], []
    for pair, width in CELLS:
        group = [votes[pair, width, t, o] for t, o in product(TURNS, ORDERS)]
        paired = [comparison({o: votes[pair, width, t, o] for o in ORDERS}) for t in TURNS]
        orders.append(paired)
        weak.append(group.count("둘다미흡"))
        winner = next((s for s in SIDES if group.count(s) >= 3), None)
        if "unknown" in group:
            cell = "unknown"
        elif winner:
            require(winner in paired, "no reversed pair for the winner")
            cell = winner
        elif paired[0] == paired[1]:
            cell = paired[0]
        else:
            cell = "mixed"
        cells.append(cell)
        signals.append({"A": 1, "B": -1}.get(cell, 0))
    problems, leads = [], []
    for p, w in CELLS:
        group = [votes[p, w, t, o] for t, o in product(TURNS, ORDERS)]
        leads.append(group.count("A") - group.count("B"))
    for i in (0, 1, 4, 5):
        group = [votes[CELLS[k] + (t, o)] for k in (i, i+2) for t, o in product(TURNS, ORDERS)]
        known = sum(v in (*SIDES, "동률", "동일", "둘다미흡") for v in group)
        stable = any(o in (*SIDES, "동률", "동일") for k in (i, i+2) for o in orders[k])
        if known < 6 or not stable:
            problems.append(f"evidence/{CELLS[i][0][0]}/{CELLS[i][1]}")
    positions = Counter(records[k][0] for k, r in ROWS.items()
                        if r.get("panel") == scene and records[k][0] in LABELS[:2])
    if positions.total() >= 8 and 4*max(positions.values()) > 3*positions.total():
        problems.append("position")
    direction = None
    if not problems:
        for side, sign in (("A", 1), ("B", -1)):
            net = [sign*v for v in leads]
            if (supports(sign*v for v in signals) and sum(net) >= 4
                    and all(sum(section) > 0 for section in (net[:4], net[4:], net[::2], net[1::2]))):
                direction = side
    return dict(direction=direction, cells=cells, orders=orders, weak=weak,
                problems=problems, leads=leads, positions=dict(positions),
                counts=dict(Counter(cells)), ballots=dict(Counter(votes.values())))


def uses(records, side):
    rows = []
    for pair, width in CELLS:
        visits = [records[k] for k, r in ROWS.items() if k.startswith("u")
                  and r["pair"] == pair and r["width"] == width and r["side"] == side]
        require(len(visits) == 2, "visit count")
        counts = [sum(v[i] is True for v in visits) for i in range(2)]
        rows.append([*counts, sum(all(v) for v in visits), sum(v.count(None) for v in visits)])
    return rows


def assess(records, checks, candidate):
    validate(records, checks)
    require(candidate in SIDES, "A or B")
    base = "A" if candidate == "B" else "B"
    losses, doubts = [], []
    for pair in PAIRS:
        for key in CHECKS:
            a, b = (checks[pair][s][key] for s in (base, candidate))
            if a is True and b is False:
                losses.append(pair + "/" + key)
            elif a is None or b is not True:
                doubts.append(pair + "/" + key)
    for name, row in ROWS.items():
        if name.startswith("n") and (records[name] is None
                                      or row["side"] == candidate and not records[name]):
            doubts.append(name)
    live = {s: uses(records, s) for s in SIDES}
    if any(r[3] for s in SIDES for r in live[s]):
        doubts.append("uses/missing")
    for first in (0, 1, 4, 5):
        if sum(live[candidate][i][2] for i in (first, first+2)) < 3:
            pair, width = CELLS[first]
            doubts.append(f"uses/{pair[0]}/{width}")
    for group in ("x", "y", *WIDTHS):
        ix = [i for i, (p, w) in enumerate(CELLS) if group in (p[0], w)]
        for step, label in enumerate(("one", "two", "whole")):
            got = {s: sum(live[s][i][step] for i in ix) for s in SIDES}
            if got[candidate] < 7:
                doubts.append(f"uses/{group}/{label}")
    if sum(r[2] for r in live[base]) - sum(r[2] for r in live[candidate]) > 1:
        doubts.append("uses/gap")
    visual = {scene: panel(records, scene) for scene in PANELS}
    for scene, result in visual.items():
        doubts.extend(f"{scene}/{p}" for p in result["problems"])
        if "unknown" in result["cells"]:
            doubts.append(scene + "/missing")
        if any(result["weak"][i] + result["weak"][i+2] >= 2 for i in (0, 1, 4, 5)):
            doubts.append(scene + "/weak")
        if result["direction"] == base:
            losses.append(scene + "/baseline")
        if scene == "start":
            c = result["cells"]
            sections = (c, c[:4], c[4:], c[::2], c[1::2])
            if any(g.count(base) - g.count(candidate) >= 2 for g in sections) or any(
                    c[i] == c[i+2] == base for i in (0, 1, 4, 5)):
                doubts.append("start/reversal")
    if visual["use"]["direction"] != candidate:
        doubts.append("use/scope")
    verdict = "keep" if losses else "hold" if doubts else "adopt"
    return dict(verdict=verdict, losses=losses, doubts=doubts, visual=visual, live=live)
