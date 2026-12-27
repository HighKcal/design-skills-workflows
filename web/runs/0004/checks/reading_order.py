"""W4의 익명 표를 진단한다. 제작 조건과 최종 결정은 읽지 않는다."""

import json
import re
from collections import Counter, defaultdict
from itertools import product
from math import prod
from pathlib import Path

review = (Path(__file__).parent.parent / "review.md").read_text(encoding="utf-8")
data = json.loads(review.split("```json\n")[1].split("\n```")[0])
lines = re.findall(r"^\| (v\d\d .+?) \|$", review, flags=re.M)
pairs = ("story1", "story2", "objects1", "objects2")
groups = defaultdict(dict)
axes = ("clarity", "craft", "taste")
for line, raw in zip(lines, data["live"], strict=True):
    uid, pair, first, width, *fields = line.split(" | ")
    assert uid == raw["id"] and pair in pairs and first in ("A", "B")
    assert fields[3:] == ["○○", "○○"] and raw["first"] == raw["second"] == [True, True]
    to_side = {"first": first, "second": "AB".replace(first, ""), "tie": "tie"}
    assert fields[:3] == [to_side[raw[axis]] for axis in axes]
    groups[pair, int(width)][first] = raw
cells = [(p, w) for p in pairs for w in (390, 1440)]
assert len(lines) == 16 and all(set(groups[c]) == {"A", "B"} for c in cells)
print("모든 대화에서 두 안의 두 답 묶음 모두 확인", len(lines))
for axis in axes:
    # 두 검토자가 각자 다른 안부터 시작했다. 서로 다른 순번 선택은 같은 안이다.
    cross = Counter()
    for cell in cells:
        x, y = (groups[cell][k][axis] for k in "AB")
        code = ("둘 다 동률" if x == y == "tie" else "한쪽 동률" if "tie" in (x, y)
                else "같은 안" if x != y else "둘 다 " + x)
        cross[code] += 1
    print(axis, dict(Counter(r[axis] for r in data["live"])), dict(cross))
for half in (data["single"][:16], data["single"][16:]):
    shown = [r for r in half if "seen" in r]
    assert len(shown) == 8 and all(r["action"] == "yes" for r in shown)
    missed = [r["id"] for r in shown if not all([
        r["context"], *r["cues"], *r["seen"], *r["visible"]])]
    print("배정 반분별 F 결합 확인", len(shown) - len(missed), "/", len(shown), "미충족", missed)


def counts(rows):
    return [sum(col) for col in zip(*rows, strict=True)], sum(map(all, rows))


separate = counts([(0, 1), (1, 0), (1, 1), (1, 1)])
together = counts([(0, 0), (1, 1), (1, 1), (1, 1)])
assert separate == ([3, 3], 2) and together == ([3, 3], 3)
print("가상 사례의 묶음별 수와 동시 확인 수", separate, together)


# decision.mjs의 제한된 가정만 옮긴 예시다. 실제 표결을 다시 판정하지 않는다.
# 기술과 두 답은 모두 통과한다. 명료성의 동률 위치만 고정하고 나머지는
# 기준(-1)·후보(+1)가 동등하다. 완성도에는 동률이 없다.
def outcomes(pair, shared):
    turns = []
    for width, first in product((390, 1440), "AB"):
        if groups[pair, width][first]["clarity"] == "tie":
            turns.append(((0, -1), (0, 1)))
        elif shared:
            turns.append(((-1, -1), (1, 1)))
        else:
            turns.append(tuple(product((-1, 1), repeat=2)))
    result = Counter()
    for votes in product(*turns):
        clarity, craft = zip(*votes, strict=True)
        loss = any(col.count(-1) >= 3 for col in (clarity, craft))
        opposed = any(col[i:i+2] == (-1, -1) for col in (clarity, craft) for i in (0, 2))
        result[loss, opposed, clarity.count(1) >= 3, craft.count(1) >= 3] += 1
    return result


for shared in (False, True):
    baskets = [outcomes(p, shared) for p in pairs]
    total = Counter()
    for combo in product(*baskets):
        losses, holds, gains, art = zip(*combo, strict=True)
        supports = any(gains[:2]) and any(gains[2:]) and any(art)
        name = "keep" if any(losses) else "hold" if any(holds) or not supports else "adopt"
        total[name] += prod(b[k] for b, k in zip(baskets, combo, strict=True))
    assert sum(total.values()) == 2 ** (16 if shared else 27)
    assert total["adopt"] == (954 if shared else 428740)
    print("같은 표" if shared else "독립 표", dict(total),
          {k: f"{n / sum(total.values()):.3%}" for k, n in total.items()})


# 다음 회차에 적용할 수 있는 대안. 가로는 묶음, 세로는 묶음 내 배정 자리다.
def check_grid(grid):
    # 의뢰 묶음, 배정 자리, 제작쌍, 첫 안·첫 폭 조합의 네 변수 중 둘을
    # 골랐을 때 4×4 값이 한 번씩 나타나는지 대조한다.
    assert len(grid) == 16
    for a in range(4):
        for b in range(a + 1, 4):
            assert {(r[a], r[b]) for r in grid} == set(product(range(4), repeat=2))


grid = [(i, j, i ^ (0, 2, 3, 1)[j], i ^ j) for i, j in product(range(4), repeat=2)]
check_grid(grid)
print("대체 배정안의 6개 교차표 검산 통과")
