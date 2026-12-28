"""Count the exact set of button experiments written by steady.mjs to standard output."""
import itertools
import json
import sys
from collections import Counter

ENGINES = ("chromium", "firefox", "webkit")
SIZES = (1440, 390, 768, 320)
ROUTES = {(4, 15): "middle", (15, 4): "middle", (10, 17): "end", (10, 1): "end"}
FACTORS = tuple(itertools.product((False, True), repeat=3))


def verify(lines):
    expected = set(itertools.product(ENGINES, SIZES, ROUTES, FACTORS))
    totals = Counter()
    finished = Counter()
    displaced = Counter()
    other = Counter()
    for line in lines:
        record = json.loads(line)
        route = record["from"], record["to"]
        factors = tuple(record[key] for key in ("after", "hold", "follow"))
        key = record["engine"], record["width"], route, factors
        if key not in expected or any(type(choice) is not bool for choice in factors):
            raise ValueError(f"Duplicate or unexpected trial {key}")
        expected.remove(key)
        if record["view"] != ROUTES[route]:
            raise ValueError(f"Unexpected start {key}")
        end = record["reached"]
        complete = end == route[1]
        loss = record["firstLoss"]
        if not min(route) <= end <= max(route) or not isinstance(end, int):
            raise ValueError(f"Unexpected result {key}")
        if not complete and (factors[-1] or not loss or loss["at"] != end):
            raise ValueError(f"No explanation for incomplete trace {key}")
        if complete and not factors[-1] and loss is not None:
            raise ValueError(f"Trace continued past a miss {key}")
        if loss and (loss["move"] > record["maxMove"] or not min(route) <= loss["at"] <= max(route)):
            raise ValueError(f"Inconsistent displacement {key}")
        for group in (factors, (record["engine"], *factors), (record["width"], *factors)):
            totals[group] += 1
            finished[group] += complete
            displaced[group] += loss is not None
            if loss and loss["under"] is not None:
                other[group] += 1
    if expected:
        raise ValueError(f"Missing {len(expected)} trials")
    return totals, finished, displaced, other


if __name__ == "__main__":
    totals, finished, displaced, other = verify(sys.stdin)
    print("단추 위치 · 높이 보존 · 누른 방식 · 도달 · 원래 중심 이탈 · 다른 조작 · 도달 수(브라우저별 / 폭별)")
    print(*ENGINES, *SIZES)
    for factors in FACTORS:
        after, hold, follow = factors
        print("뒤" if after else "앞", "보존" if hold else "기본",
              "추적" if follow else "고정",
              f"{finished[factors]}/{totals[factors]}", displaced[factors], other[factors],
              *(finished[(key, *factors)] for key in (*ENGINES, *SIZES)))
