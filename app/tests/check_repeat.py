"""Longer check. Run python3 -B -m tests.check_repeat from app/."""
from collections import Counter
from itertools import product
from research.repeat import matrices
from tests.test_repeat import expand, oracle, resolve


def audit():
    rows = tuple(map("".join, product("AB=?", repeat=4)))
    concrete = [row for row in rows if "?" not in row]
    wins = {row for row in concrete if oracle(row, "A")}
    joint = {(x, y): resolve([x, y]) for x, y in product(concrete, repeat=2)}
    expanded = {row: expand(row) for row in rows}
    certain = {row for row in rows if wins.issuperset(expanded[row])}
    counts = Counter()
    for x, y in product(rows, repeat=2):
        counts["pairs"] += 1
        a = {joint[v, w] for v, w in product(expanded[x], expanded[y])}
        b = {joint[w, v] for v, w in product(expanded[x], expanded[y])}
        goals = {"x": x, "y": y}
        if (matrices(goals, ["xy"]) != a or matrices(goals, ["yx"]) != b
                or matrices(goals, ["xy", "yx"]) != a | b or matrices(goals) != a | b):
            raise AssertionError(goals)
        if a | b <= wins and x not in certain and y not in certain:
            counts["different_goals"] += 1
        if x in certain and not a <= wins:
            counts["one_goal_only"] += 1
        if (a | b).isdisjoint(wins):
            # A deliberately flawed baseline lets each cell pick its own order.
            independent = set(map("".join, product(*map(set, zip(*(a | b))))))
            if not independent.isdisjoint(wins):
                counts["mixed_orders"] += 1
    return counts


if __name__ == "__main__":
    checked = audit()
    print(dict(checked))
    if checked != {"pairs": 65536, "different_goals": 54, "one_goal_only": 512,
                   "mixed_orders": 5792}:
        raise SystemExit("Inspect changed totals.")
