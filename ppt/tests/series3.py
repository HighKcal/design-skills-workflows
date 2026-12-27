"""Test the discriminatory power of the exercises, independently of any presentation."""
import argparse
from collections import Counter
import csv
from itertools import combinations, permutations, product
from pathlib import Path
import sqlite3
import sys

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.render import local


def verify(condition, message):
    if not condition:
        raise ValueError(message)


def bird_rules():
    """One hypothetical, identity-invariant family, with most recently opened always first."""
    # Complete lists keep the other two pictures (in either order) on a repeated opening.
    # An unseen picture may retain any ordered pair from three, or one/two from two.
    options = [list(permutations([j for j in range(3) if i != j])) for i in range(3)]
    options += [list(permutations(range(3), 2)), [(0,), (1,), (0, 1), (1, 0)]]
    return list(product(*options))


def show(rule, order, actions):
    rows = []
    for opened in actions:
        side = order.index(opened) if opened in order else (3 if len(order) == 3 else 4)
        if len(order) < 3 and opened in order:
            # A rule with the wrong number retained was already contradicted.
            return rows
        order = opened + "".join(order[j] for j in rule[side])
        rows.append(order)
    return rows


def birds():
    # J = jay, F = flamingo, O = owl, E = eagle. Every state matters.
    examples = [("JFO", "OE", ["OJF", "EOJ"]),
                ("FEO", "EJ", ["EFO", "JEF"]),
                ("FEO", "OJ", ["OFE", "JOF"]),
                ("FE", "JJ", ["JFE", "JFE"])]
    rules = bird_rules()
    counts = [len(rules)]
    for initial, inputs, expected in examples:
        rules = [r for r in rules if show(r, initial, inputs) == expected]
        counts.append(len(rules))
    verify(counts == [192, 16, 8, 8, 1], "그림 이름에 무관한 규칙의 구별 수 확인 필요")
    verify([("O" + "JFO")[:3], ("E" + "OJF")[:3]] == examples[0][2], "복사 반례")
    verify(("E" + "FEO")[:3] == "EFE" and ("J" + "EFE")[:3] == "JEF", "중간 오류 누락 반례")
    print("그림 순서 가설 수", counts)


def nonempty(xs):
    for n in range(1, len(xs) + 1):
        yield from combinations(xs, n)


def parks(path):
    parks, years, starts = ("ACAD", "ZION", "GRCA"), (2023, 2024), range(4, 10)
    data = {}
    with local(path).open(encoding="ascii", newline="") as fp:
        for r in csv.DictReader(fp):
            key = r["park_code"], int(r["year"]), int(r["month"])
            verify(key not in data, "중복 행")
            data[key] = int(r["recreation_visits"])
    verify(set(data) == set(product(parks, years, range(1, 13))) and min(data.values()) >= 0, "입력 오류")
    totals = {(p, s): tuple(sum(data[p, y, m] for m in range(s, s + 3)) for y in years)
              for p, s in product(parks, starts)}
    score = {k: min(t) for k, t in totals.items()}
    db = sqlite3.connect(":memory:")
    try:
        db.execute("create table visits(p text, y integer, m integer, v integer)")
        db.executemany("insert into visits values (?,?,?,?)", [(*k, v) for k, v in data.items()])
        independent = {(p, m): v for p, m, v in db.execute("""
            with quarterly as (
              select p, m, sum(v) over (partition by p, y order by m
                rows between current row and 2 following) as visits3 from visits
            )
            select p, m, min(visits3) from quarterly where m between 4 and 9 group by p, m
        """)}
        verify(score == independent, "파이썬과 SQL 집계가 다릅니다.")
    finally:
        db.close()
    ranked = sorted(score, key=score.get, reverse=True)
    verify(ranked[:2] == [("ACAD", 7), ("ACAD", 6)]
           and score[ranked[0]] - score[ranked[1]] == 76971, "추천과 차선 확인 필요")
    wrong = {
        "2023": {k: a for k, (a, b) in totals.items()},
        "2024": {k: b for k, (a, b) in totals.items()},
        "월별 최솟값 합": {(p, s): sum(min(data[p, y, m] for y in years) for m in range(s, s + 3))
                      for p, s in score},
        "평균": {k: a + b for k, (a, b) in totals.items()},  # Divide by 2 only after comparing.
    }
    for table in [score, *wrong.values()]:
        verify(len(set(table.values())) == 18, "데이터에 동률이 있습니다.")
    for method in ["2023", "월별 최솟값 합"]:
        check = wrong[method]
        verify(sorted(check, key=check.get, reverse=True)[:2] == ranked[:2]
               and all(check[k] == score[k] for k in ranked[:2]), "비교 규칙의 반례 확인 필요")
    changes = Counter()
    scenarios = list(product(nonempty(parks), nonempty(starts)))
    for ps, ms in scenarios:
        available = list(product(ps, ms))
        chosen = max(available, key=score.get)
        changes.update(name for name, values in wrong.items() if max(available, key=values.get) != chosen)
    verify(len(scenarios) == 441 and list(changes[name] for name in wrong) == [40, 33, 16, 9],
           "제한된 선택지 오독 검산 필요")
    for ps, ms, answer in [(parks, (5,), ("ACAD", 5)), (("GRCA",), (5, 6), ("GRCA", 5)),
                           (("GRCA", "ZION"), (4, 6), ("ZION", 6))]:
        verify(max(product(ps, ms), key=score.get) == answer, "추가 문항 검산 필요")
    print("가용 집합", len(scenarios), "다른 선택", dict(changes))
    for p in parks:
        print(p, *[f"{score[p, s]:,}" for s in starts])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("visits", type=Path, help="NPS 72행 자료")
    birds()
    parks(parser.parse_args().visits)
