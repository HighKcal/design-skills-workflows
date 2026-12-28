"""web/에서 python3 -B research/at-use/balance.py. 배정 후보만 검산한다."""

from collections import Counter
from itertools import permutations, product
from runpy import run_path


source = run_path("research/at-use/order.py")
original = tuple(source["rotations"]())
source["check"](original)
blocks, slots, pairs, jobs, starts = zip(*original, strict=True)
binary = ("과제", "반복", "역할", "폭")


def balanced(first, *columns):
    # 각 수준에서 먼저 시작한 A와 B의 횟수가 같은가?
    totals = Counter()
    for side, *level in zip(first, *columns, strict=True):
        totals[tuple(level)] += 1 if side == "AB" else -1
    return not any(totals.values())


def report(p, j, first):
    source["check"](tuple(zip(blocks, slots, p, j, first, strict=True)))
    factors = tuple(zip(*(tuple(pair) + job for pair, job in zip(p, j, strict=True))))
    within = tuple(binary[i] for i in range(4) if not balanced(first, blocks, factors[i]))
    across = []
    for x, y in product(range(2), range(2, 4)):
        if not balanced(first, factors[x], factors[y]):
            counts = Counter(zip(first, factors[x], factors[y], strict=True))
            assert sorted(counts.values()) == [4, 4, 4, 4]
            across.append(binary[x] + "×" + binary[y])
    pair_width = balanced(first, p, factors[3])
    task_job = balanced(first, factors[0], j)
    return within, tuple(across), pair_width, task_job


def fixed():
    print("첫 자리 / 바뀐 행 / 블록 안 불균형 / 과제·반복과 역할·폭 간 불균형 / 제작쌍×폭 균형 / 과제×역할×폭 균형")
    result = {}
    for first in product(("AB", "BA"), repeat=16):
        if all(balanced(first, col) for col in (blocks, slots, pairs, jobs)):
            label = "".join(side[0] for side in first)
            result[label] = report(pairs, jobs, first)
            print(label, sum(a != b for a, b in zip(first, starts)), *result[label])
    assert len(result) == 6 and all(row[0] for row in result.values())
    assert result["AABBBBAABBAAAABB"] == (("과제",), (), False, True)


def latin(values, prefix=()):
    # 블록을 한 줄씩 채운다. 차례별로 같은 값이 다시 나오지 않게 한다.
    if len(prefix) == 16:
        yield prefix
        return
    for row in permutations(values):
        if all(v not in prefix[i::4] for i, v in enumerate(row)):
            yield from latin(values, prefix + row)


def diagonal(square):
    # 블록 안에서 역할과 폭을 동시에 균형화하려면 먼저 시작할 A 둘이
    # 2×2의 대각선을 차지한다. 각 블록의 첫 칸과 다른 대각선을 1로 둔다.
    bits = []
    for i in range(0, 16, 4):
        x, y = square[i]
        bits.extend((a == x) != (b == y) for a, b in square[i:i+4])
    return tuple(bits)


def reassigned():
    grids = [(j, diagonal(j)) for j in latin(source["JOBS"])]
    counts = Counter()
    best = []
    minimum = 17
    min_repeat = 17
    for p in latin(source["PAIRS"]):
        for j, pattern in grids:
            if len(set(zip(p, j))) != 16:
                continue
            for flips in product((False, True), repeat=4):
                first = tuple("BA" if bit ^ flips[b - 1] else "AB"
                              for b, bit in zip(blocks, pattern))
                if not all(balanced(first, col) for col in (slots, p, j)):
                    continue
                within, across, pair_width, task_job = report(p, j, first)
                rows = tuple(zip(blocks, slots, p, j, first, strict=True))
                edits = sum(a != b for a, b in zip(rows, original, strict=True))
                if within == ("반복",) and not across and pair_width and task_job:
                    min_repeat = min(min_repeat, edits)
                if within:
                    continue
                assert len(across) == 1
                counts[across[0]] += 1
                if edits < minimum:
                    minimum, best = edits, []
                if edits == minimum:
                    best.append(rows)
    assert sorted(counts.values()) == [1152] * 4
    assert (minimum, len(best), min_repeat) == (8, 2, 12)
    print("블록 안의 네 교차가 모두 균형일 때 4:0인 교차", dict(counts))
    for rows in best:
        changes = [(a, b) for a, b in zip(original, rows) if a != b]
        assert all(a[:3] == b[:3] and a[3][1] == b[3][1] and a[4] == b[4]
                   for a, b in changes)
        widths = {a[3][1] for a, b in changes}
        assert len(widths) == 1
        print("최소 변경", minimum, "행,", widths.pop(), "px에서만 역할 교환")
    print("블록×반복만 허용하고 두 세부 균형도 지키는 최소 변경", min_repeat, "행")


def examples():
    swap = {"handoff": "flow", "flow": "handoff"}
    j = tuple((swap[r] if w == 1440 else r, w) for r, w in jobs)
    p = tuple({"Y1": "Y2", "Y2": "Y1"}.get(x, x) for x in pairs)
    assert report(pairs, j, starts) == ((), ("반복×역할",), True, True)
    assert report(p, j, starts) == (("반복",), (), True, True)
    assert sum(a != b for a, b in zip(zip(pairs, jobs), zip(p, j))) == 12


if __name__ == "__main__":
    fixed()
    reassigned()
    examples()
