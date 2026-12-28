"""Check a 2 × 2 replication without counting four independent wins.

Input order for each goal: A1:B1, A1:B2, A2:B1, A2:B2.
A single priority order applies to all four comparisons. See repeat.md.
"""
from itertools import product
import json
import sys

from lab import check
from research.priorities import check_orders, named, possible, unique


WORKS = ("A1", "A2", "B1", "B2")
CELLS = ("A1-B1", "A1-B2", "A2-B1", "A2-B2")


def direction(matrix):
    """A resolved matrix survives either pairing and removal of any work."""
    for side, other in (("A", "B"), ("B", "A")):
        if other not in matrix and matrix.count(side) >= 3:
            return side
    return "-"


def permits(rows, target):
    """Is there a common order giving these four results?

    Each unknown may independently resolve either way or tie. A desired tie
    must be possible in every row. For the other cells we can move any row
    that matches all the still open cells (or ties there) to the front.
    This fixes at least one cell or makes no progress. Resolved cells never
    constrain the rest of the order. At most four successful passes suffice.
    """
    pending = {i for i, v in enumerate(target) if v != "="}
    if any(v == "=" and any(row[i] in "AB" for row in rows) for i, v in enumerate(target)):
        return False
    while pending:
        before = len(pending)
        for row in rows:
            if all(row[i] in ("=", "?", target[i]) for i in pending):
                pending = {i for i in pending if row[i] == "="}
        if len(pending) == before:
            return False
    return True


def matrices(goals, orders=None):
    """Possible joint outcomes, not the product of four independent order choices."""
    if orders is None:
        # The state space is fixed even when many goals have no stated priority.
        rows = tuple(goals.values())
        return {"".join(m) for m in product("AB=", repeat=4) if permits(rows, m)}
    found = set()
    for order in orders:
        cells = [possible(goals[key][i] for key in order) for i in range(4)]
        found.update(map("".join, product(*cells)))
    return found


def directions(outcomes):
    return sorted({direction(matrix) for matrix in outcomes})


def assess(data):
    check(isinstance(data, dict) and {"required", "differences"} <= data.keys()
          <= {"required", "differences", "orders"}, "required, differences, 선택 항목 orders 확인")
    required, goals = data["required"], data["differences"]
    check(named(required) and all(isinstance(row, list) and len(row) == 4
          and all(v in ("pass", "fail", "?") for v in row) for row in required.values()),
          "필수조건마다 A1, A2, B1, B2의 상태를 적습니다.")
    check(named(goals) and all(isinstance(row, str) and len(row) == 4
          and set(row) <= set("AB=?") for row in goals.values()),
          "각 항목은 A1-B1, A1-B2, A2-B1, A2-B2 순서의 A, B, =, ? 네 글자입니다.")
    if "orders" in data:
        check_orders(data["orders"], goals)

    outcomes = matrices(goals, data.get("orders"))
    overall = directions(outcomes)
    separate = {key: directions(matrices(goals, [[key]])) for key in goals}
    unresolved = {key: [CELLS[i] for i, v in enumerate(row) if v == "?"]
                  for key, row in goals.items() if "?" in row}
    gaps = {v: {key: [WORKS[i] for i, r in enumerate(row) if r == v]
                for key, row in required.items() if v in row}
            for v in ("?", "fail")}
    if gaps["?"]:
        result = "미검증"
    elif gaps["fail"]:
        result = "필수조건 미충족"
    elif len(overall) > 1:
        result = "판단 유보"
    else:
        result = {"A": "A 우세 반복", "B": "B 우세 반복", "-": "반복 조건 불성립"}[overall[0]]
    return {"result": result, "missing": gaps["?"], "failed": gaps["fail"],
            "unresolved": unresolved,
            "if_all_pass": {"overall": overall, "by_goal": separate,
                            "examples": {d: min(m for m in outcomes if direction(m) == d)
                                         for d in overall}}}


if __name__ == "__main__":
    try:
        print(json.dumps(assess(json.load(sys.stdin, object_pairs_hook=unique)), ensure_ascii=False))
    except ValueError as exc:
        sys.exit(str(exc))
