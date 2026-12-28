"""서로 다른 한 안을 읽는 두 대화의 배정과, 평가 방식의 가상 반례."""

from collections import Counter
from fractions import Fraction
from itertools import combinations, product


PAIRS = ("X1", "Y2", "X2", "Y1")
JOBS = (("flow", 390), ("handoff", 1440), ("handoff", 390), ("flow", 1440))


def rotations():
    # 네 수준의 순서표 세 개를 겹친다. 마지막 열의 낮은 비트만 두 안의 시작 순서로 쓴다.
    for block, slot in product(range(4), repeat=2):
        pair = block ^ (0, 2, 3, 1)[slot]
        job = block ^ slot
        start = (block ^ (0, 3, 1, 2)[slot]) % 2
        yield block + 1, slot + 1, PAIRS[pair], JOBS[job], "BA" if start else "AB"


def check(rows):
    levels = (range(1, 5), range(1, 5), PAIRS, JOBS)
    for i, j in combinations(range(4), 2):
        assert Counter((r[i], r[j]) for r in rows) == Counter(product(levels[i], levels[j]))
    for i, values in enumerate(levels):
        assert Counter((r[i], r[4]) for r in rows) == Counter({
            k: 2 for k in product(values, ("AB", "BA"))
        })
    # 두 자리는 각각 독립된 검토자다. 한 사람이 두 안을 보지 않는다.
    actual = [(pair, *job, side) for _, _, pair, job, sides in rows for side in sides]
    want = product(PAIRS, ("flow", "handoff"), (390, 1440), "AB")
    assert Counter(actual) == Counter(want)


def counterexamples():
    # A에는 좁은 창에서 단서가 없다. 두 안을 함께 본 사람이 B의 답을 가져오는 경우.
    seen = remembered = 0
    for width, order in product((390, 1440), ("AB", "BA")):
        seen += width == 1440
        remembered += width == 1440 or order == "BA"
    assert (seen, remembered) == (2, 3)
    print("A에서 읽을 수 있는 경우", seen, "B의 답도 재사용", remembered, "각 4건 중")

    # 행은 제작 반복, 열은 시점. 각 시점의 우세 횟수가 같아도 동시 개선은 다르다.
    split = [(1, 0), (0, 1)]
    same = [(1, 1), (0, 0)]
    totals = [tuple(map(sum, zip(*rows, strict=True))) for rows in (split, same)]
    both = [sum(map(all, rows)) for rows in (split, same)]
    assert totals == [(1, 1), (1, 1)] and both == [0, 1]
    print("시점별 우세", totals, "같은 제작에서 두 시점 우세", both)

    # 독립적인 공정한 동전 모형이다. 같은 모델의 실제 판정 확률을 추정하지 않는다.
    outcomes = list(product((0, 1), repeat=4))  # 두 번의 기준과 후보
    p = Fraction(sum((a, b, c, d) == (0, 1, 0, 1) for a, b, c, d in outcomes), len(outcomes))
    assert p == Fraction(1, 16)
    print(f"한 칸 반복 개선 {float(p):.2%}, 독립 8칸 중 한 곳 이상 {float(1-(1-p)**8):.2%}")


if __name__ == "__main__":
    table = list(rotations())
    check(table)
    print("블록 차례 제작쌍 역할 폭 독립 대화 두 곳의 시작 순서")
    for block, slot, pair, (role, width), order in table:
        print(block, slot, pair, role, width, order)
    counterexamples()
