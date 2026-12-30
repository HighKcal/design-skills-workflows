"""Masked W7 review jobs. A fresh context for each row, never a panel per reader."""
from collections import Counter
from itertools import product
import json
import sys

PAIRS = ("x1", "y1", "x2", "y2")
SIDES = ("A", "B")
WIDTHS = (390, 1440)
PROMPTS = ("copy", "change")
PANELS = ("first", "commit")
CELLS = tuple(product(PAIRS, WIDTHS))
# Interleave tasks, first pair and width. Reverse panel order across repetitions.
ORDER = ("y2", "x1", "y1", "x2")


def assignments():
    out = {}
    for step, (block, slot) in enumerate(product(range(2), range(4))):
        pair = ORDER[(slot + block * 2) % 4]
        w = block ^ (slot % 2)
        # A second block also needs the opposite width for this exact pair.
        common = dict(pair=pair, width=WIDTHS[w])
        for j in range(2):
            side = SIDES[(block + slot + j) % 2]
            out[f"u{step*2+j+1:02}"] = dict(**common, side=side)
            for turn in range(2):
                idx = turn * 16 + step * 2 + j + 1
                start = (block + slot + turn) % 2
                out[f"s{idx:02}"] = dict(**common, side=SIDES[(start+j) % 2],
                                          first=PROMPTS[(start+slot//2) % 2])
                # Neighbours see a position-only reversal. In the next round both
                # the panel seen first and the side discussed first change.
                out[f"v{idx:02}"] = dict(
                    **common, order=("AB", "BA")[(start+j) % 2],
                    observe=("L", "R")[(turn+slot//2+block) % 2],
                    options=("LR", "RL")[(turn+slot) % 2],
                    first=PANELS[(turn+block+slot//2+slot) % 2])
    return dict(sorted(out.items()))


def verify():
    jobs = assignments()
    assert len(jobs) == 80
    for name, key, values in (
            ("u", ("side",), (SIDES,)),
            ("s", ("side", "first"), (SIDES, PROMPTS)),
            ("v", ("order", "first"), (("AB", "BA"), PANELS)),
            ("v", ("order", "observe"), (("AB", "BA"), ("L", "R"))),
            ("v", ("order", "options"), (("AB", "BA"), ("LR", "RL")))):
        rows = [r for k, r in jobs.items() if k.startswith(name)]
        counts = Counter(tuple(r[k] for k in ("pair", "width", *key)) for r in rows)
        assert counts == Counter(product(PAIRS, WIDTHS, *values))
    for i in range(1, 33, 2):
        a, b = (jobs[f"v{n:02}"] for n in (i, i+1))
        assert dict(a, order=a["order"][::-1]) == b
    for i in range(1, 17):
        a, b = (jobs[f"s{n:02}"] for n in (i, i+16))
        assert a["side"] != b["side"] and a["first"] != b["first"]
        assert a["pair"] == b["pair"] and a["width"] == b["width"]


if __name__ == "__main__":
    verify()
    if "--json" in sys.argv:
        print(json.dumps(assignments()))
    else:
        for k, record in assignments().items():
            print(k, *record.values())
