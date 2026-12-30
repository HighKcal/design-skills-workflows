"""Predeclared W7 decision. Reviewers' text and evidence precede encoding."""
from collections import Counter, defaultdict
import json
from pathlib import Path
import sys

from schedule import assignments, PAIRS, PANELS, PROMPTS, SIDES, WIDTHS

JOBS = assignments()
NEEDS = ("content", "change", "return", "file", "keys", "pointer", "access")
GOALS = ("select", "resume", "copy", "finish")
VOTES = ("왼쪽", "오른쪽", "동률", "동일", "둘다미흡", "보류")
POSITIONS = VOTES[:2]


def flags(keys, row):
    if not isinstance(row, dict) or set(row) != set(keys):
        raise ValueError(f"expected {keys}")
    if any(v is not None and type(v) is not bool for v in row.values()):
        raise ValueError("true / false / null only")


def validate(data):
    if set(data) != {"jobs", "sites"}:
        raise ValueError("jobs and sites required")
    sites = data["sites"]
    jobs = data["jobs"]
    if set(sites) != {p+s for p in PAIRS for s in SIDES} or jobs.keys() != JOBS.keys():
        raise ValueError("job or site missing")
    for row in sites.values():
        flags(NEEDS, row)
    for key, row in jobs.items():
        if key[0] in "us":
            flags(GOALS if key[0] == "u" else PROMPTS, row)
            continue
        if set(row) != set(PANELS):
            raise ValueError(key)
        for panel in row.values():
            if set(panel) != {"word", "supported"} or panel["word"] not in (*VOTES, None):
                raise ValueError(key)
            flags(("supported",), {"supported": panel["supported"]})
            if panel["word"] is None and panel["supported"] is not None:
                raise ValueError("missing word needs unknown support")


def tally(data):
    """Edges only for a matched pair, viewport and order. No substitution across cells."""
    validate(data)
    unknown = []
    singles = {"u": {}, "s": {}}
    visuals = {name: defaultdict(dict) for name in PANELS}
    for key, a in JOBS.items():
        row = data["jobs"][key]
        cell = (a["pair"], a["width"])
        if key.startswith("v"):
            for name in PANELS:
                word, ok = row[name]["word"], row[name]["supported"]
                if ok is None:
                    unknown.append(key + "/" + name)
                chosen = a["order"][POSITIONS.index(word)] if word in POSITIONS else None
                visuals[name][cell][int(key[1:])] = (word, ok, chosen)
        else:
            if None in row.values():
                unknown.append(key)
            identity = cell + (a.get("first"), a["side"])
            singles[key[0]][identity] = None if None in row.values() else all(row.values())
    for site, row in data["sites"].items():
        if None in row.values():
            unknown.append(site)
    vision = {}
    for name, panels in visuals.items():
        wins = {s: [] for s in SIDES}
        counts = Counter()
        supported = Counter()
        weak = []
        for (pair, width), rows in sorted(panels.items()):
            cell = f"{pair}/{width}"
            n = Counter(side for word, ok, side in rows.values() if ok and side)
            counts.update(word for word, ok, side in rows.values())
            supported.update(word for word, ok, side in rows.values() if ok)
            # At least one exact reversal must preserve the same supported answer.
            stable = set()
            for j, (word, ok, side) in rows.items():
                other, valid, decision = rows[j+1 if j % 2 else j-1]
                if ok and valid and (side or word) == (decision or other):
                    stable.add(side or word)
            for s in SIDES:
                if s in stable and 2*n[s] > sum(n.values()):
                    wins[s].append(cell)
            valid_count = sum(1 for w, ok, _ in rows.values() if ok and w != "보류")
            if (valid_count < 3 or not (stable - {"보류"})
                    or sum(1 for w, ok, _ in rows.values() if ok and w == "둘다미흡") >= 2):
                weak.append(cell)
        def tilted(labels):
            lv, rv = (labels[pos] for pos in POSITIONS)
            return lv+rv >= 8 and 4*max(lv, rv) > 3*(lv+rv)
        vision[name] = dict(wins=wins, weak=weak, counts={k: counts[k] for k in VOTES},
                            supported={k: supported[k] for k in VOTES},
                            raw_position=tilted(counts), position=tilted(supported))
    return singles, unknown, vision


def fully_positive(entries, wins):
    return (len(entries) >= 14 and len({p for p, w, q in wins}) >= 3
            and {w for p, w, q in wins} == set(WIDTHS)
            and {p[0] for p, w, _ in wins if all((p, w, first) in wins for first in PROMPTS)}
            == {"x", "y"})


def decide(data, side):
    if side not in SIDES:
        raise ValueError("unknown candidate")
    other, = set(SIDES) - {side}
    scores, unknown, vision = tally(data)
    passed = {t: {s: [r[:3] for r, ok in rows.items() if r[-1] == s and ok] for s in SIDES}
              for t, rows in scores.items()}
    s = scores["s"]
    gains = {a: [row for row in passed["s"][a] if s[(*row, b)] is False]
             for a, b in [(side, other), (other, side)]}
    sites = data["sites"]
    failures = [p+"/"+k for p in PAIRS for k in NEEDS if sites[p+side][k] is False]
    regressions = [f for f in failures if sites[f[:2]+other][f[3:]] is True]
    reasons = []
    if regressions:
        reasons.append("lost requirement")
    if (not unknown and not gains[side]
            and fully_positive(passed["s"][other], gains[other])):
        reasons.append("reverse handoff advantage")
    if reasons:
        result = "keep"
    else:
        if unknown or failures:
            reasons.append("unchecked or failed")
        if gains[other] or not fully_positive(passed["s"][side], gains[side]):
            reasons.append("handoff")
        if len(passed["u"][side]) < 7 or set(passed["u"][other]) - set(passed["u"][side]):
            reasons.append("solo")
        for name, v in vision.items():
            a, b = (v["wins"][k] for k in (side, other))
            if (v["weak"] or v["position"] or len(b) >= len(a)+2
                    or any(sum(k.startswith(t) for k in b) >= 2 + sum(k.startswith(t) for k in a)
                           for t in ("x", "y"))
                    or any(sum(k.endswith("/"+str(w)) for k in b) >= 2 + sum(k.endswith("/"+str(w)) for k in a)
                           for w in WIDTHS)):
                reasons.append(name)
        result = "hold" if reasons else "adopt"
    return dict(result=result, reasons=reasons, unknown=unknown, failures=failures,
                regressions=regressions, wins=gains, completed={
                    t: {k: len(v) for k, v in group.items()} for t, group in passed.items()},
                visual=vision)


if __name__ == "__main__":
    record = json.loads(Path(sys.argv[1]).read_text())
    print(json.dumps({k: decide(record, k) for k in SIDES}, ensure_ascii=False, indent=2))
