"""W5. Inspect a sealed anonymous record symmetrically before relating it to the versions."""

from collections import Counter
from itertools import product


PAIRS = ("x1", "x2", "y1", "y2")
WIDTHS = ("390", "1440")
SIDES = ("A", "B")
ORDERS = ("AB", "BA")
PANELS = ("craft", "appeal")
JOBS = ("flow", "handoff")
TURNS = ("one", "two")
TECH = ("data", "drawing", "change", "receipt", "access")
CHOICES = ("first", "second", "tie", "weak", "unknown")
CELLS = tuple(product(PAIRS, WIDTHS))


def require(ok, where):
    if not ok:
        raise ValueError(where)


def keys(obj, expected):
    require(type(obj) is dict and set(obj) == set(expected), "expected keys " + str(expected))


def known(value):
    require(value is None or type(value) is bool, "expected true, false or null")


def validate(data):
    keys(data, PAIRS)
    for pair in data.values():
        keys(pair, ("checks", "notes", *WIDTHS))
        keys(pair["checks"], SIDES)
        keys(pair["notes"], SIDES)
        for s in SIDES:
            keys(pair["checks"][s], TECH)
            for value in pair["checks"][s].values():
                known(value)
            keys(pair["notes"][s], JOBS)
            for value in pair["notes"][s].values():
                known(value)
        for w in WIDTHS:
            cell = pair[w]
            keys(cell, (*PANELS, *JOBS))
            for panel in PANELS:
                keys(cell[panel], TURNS)
                for votes in cell[panel].values():
                    keys(votes, ORDERS)
                    for value in votes.values():
                        require(value in CHOICES, "expected ordinal choice")
            for job in JOBS:
                keys(cell[job], SIDES)
                for visits in cell[job].values():
                    keys(visits, TURNS)
                    for result in visits.values():
                        require(type(result) is list and len(result) == 2, "two steps in one visit")
                        for step in result:
                            known(step)


def compare(votes):
    """A and B are anonymous. Never count two 'second' votes as a preference."""
    keys(votes, ORDERS)
    picks = []
    for order in ORDERS:
        choice = votes[order]
        require(choice in CHOICES, "unexpected vote")
        picks.append({"first": order[0], "second": order[1]}.get(choice, choice))
    if "unknown" in picks:
        return "unknown"
    if "weak" in picks:
        return "weak" if picks.count("weak") == 2 else "concern"
    if picks[0] == picks[1]:
        return picks[0]
    if "tie" in picks:
        return "partial"
    return "both-" + votes["AB"]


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


def panel(data, axis):
    cells = []
    reversals = []
    signs = []
    weak = []
    for p, w in CELLS:
        ballots = data[p][w][axis]
        takes = [compare(ballots[t]) for t in TURNS]
        reversals.append(takes)
        mapped = []
        for turn, order in product(TURNS, ORDERS):
            choice = ballots[turn][order]
            mapped.append({"first": order[0], "second": order[1]}.get(choice, choice))
        weak.append(mapped.count("weak"))
        winner = next((s for s in SIDES if mapped.count(s) >= 3), None)
        if "unknown" in mapped:
            code = "unknown"
        elif winner:
            # Three votes always include at least one full reversal for this site.
            require(winner in takes, "no reversal for winner")
            code = winner
        elif weak[-1]:
            code = "concern"
        elif takes[0] == takes[1]:
            code = takes[0]
        else:
            code = "split"
        cells.append(code)
        signs.append({"A": 1, "B": -1}.get(code, 0))
    direction = "A" if supports(signs) else "B" if supports(-v for v in signs) else None
    return dict(cells=cells, counts=dict(Counter(cells)), direction=direction,
                weak=weak, reversals=reversals)


def use(data, side):
    out = {}
    for job in JOBS:
        rows = []
        for p, w in CELLS:
            visits = list(data[p][w][job][side].values())
            counts = [sum(v[k] is True for v in visits) for k in (0, 1)]
            whole = sum(all(v) for v in visits)
            missing = sum(v.count(None) for v in visits)
            rows.append([*counts, whole, missing])
        out[job] = rows
    return out


def assess(data, candidate):
    validate(data)
    require(candidate in SIDES, "identify the candidate only after reveal")
    base = "B" if candidate == "A" else "A"
    visual = {axis: panel(data, axis) for axis in PANELS}
    live = {s: use(data, s) for s in SIDES}
    losses, doubts = [], []
    for p in PAIRS:
        for group in ("checks", "notes"):
            rows = data[p][group]
            for key in rows[base]:
                a, b = rows[base][key], rows[candidate][key]
                label = f"{p}/{group}/{key}"
                if group == "checks" and a is True and b is False:
                    losses.append(label)
                elif a is None or b is not True:
                    doubts.append(label)
    for job in JOBS:
        if any(r[3] for s in SIDES for r in live[s][job]):
            doubts.append(job + "/missing")
        for i in (0, 4):
            task = PAIRS[i//2][0]
            for j, width in enumerate(WIDTHS):
                got = sum(live[candidate][job][k][2] for k in (i+j, i+j+2))
                if got < 3:
                    doubts.append(f"{task}/{job}/{width}")
            total = {s: sum(r[2] for r in live[s][job][i:i+4]) for s in SIDES}
            if total[base] - total[candidate] > 1:
                doubts.append(f"{task}/{job}/gap")
    # A defect spread across different tasks, widths or roles can escape smaller groups.
    for group in ("x", "y", *WIDTHS, *JOBS):
        subset = [(i, job) for i, (p, w) in enumerate(CELLS)
                  for job in JOBS if group in (p[0], w, job)]
        require(len(subset) == 8, "sixteen visits per section")
        for step, name in enumerate(("first", "second", "whole")):
            totals = {s: sum(live[s][job][i][step] for i, job in subset) for s in SIDES}
            if totals[base] - totals[candidate] > 1 or totals[candidate] < 14:
                doubts.append(f"section/{group}/{name}")
    for axis, result in visual.items():
        counts = result["counts"]
        if counts.get("unknown"):
            doubts.append(axis + "/missing")
        if any(result["weak"][i] + result["weak"][i+2] >= 2 for i in (0,1,4,5)):
            doubts.append(axis + "/weak")
        if result["direction"] == base:
            losses.append(axis + "/baseline")
        repeated = any(result["cells"][i] == result["cells"][i+2] == base for i in (0,1,4,5))
        if axis == "appeal" and (repeated or counts.get(base, 0) - counts.get(candidate, 0) >= 2):
            doubts.append("appeal/reversal")
    if visual["craft"]["direction"] != candidate:
        doubts.append("craft/scope")
    status = "keep" if losses else "hold" if doubts else "adopt"
    return dict(verdict=status, losses=losses, doubts=doubts, visual=visual, live=live)
