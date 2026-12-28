"""Descriptive W5 diagnostics only. Each match reuses the same four anonymous votes."""
from collections import Counter
from itertools import product
import json

from ledger import ledger, run
from rule import CELLS, CHOICES, PANELS, validate

# Within a cell the four records are (turn one AB, one BA, two AB, two BA).
# A single record appears exactly once per matching. Never pool the matchings.
MATCHINGS = {
    "repeat": ((0, 2), (1, 3)),
    "reverse": ((0, 1), (2, 3)),
    "cross": ((0, 3), (2, 1)),
}
LOCATIONS = tuple(product(("one", "two"), ("AB", "BA")))


def pair(order1, vote1, order2, vote2):
    """Only directional choices can agree on a particular site."""
    for order, vote in ((order1, vote1), (order2, vote2)):
        if order not in ("AB", "BA") or vote not in CHOICES:
            raise ValueError("unexpected order or vote")
    if "unknown" in (vote1, vote2):
        return "unknown"
    if vote1 not in ("first", "second") or vote2 not in ("first", "second"):
        return "non-directional"
    left = order1[0 if vote1 == "first" else 1]
    right = order2[0 if vote2 == "first" else 1]
    if left == right:
        return left
    if vote1 == vote2:
        return "both-" + vote1
    return "changed"


def summarize(ballots):
    entries = [(order, ballots[turn][order]) for turn, order in LOCATIONS]
    return {name: [pair(*entries[i], *entries[j]) for i, j in joins]
            for name, joins in MATCHINGS.items()}


def counts(data):
    validate(data)
    rows = {}
    for axis in PANELS:
        totals = {name: Counter() for name in MATCHINGS}
        for p, width in CELLS:
            for method, values in summarize(data[p][width][axis]).items():
                totals[method].update(values)
        rows[axis] = totals
    return rows


if __name__ == "__main__":
    print(json.dumps(counts(ledger((run/"review.md").read_text())), indent=2, sort_keys=True))
