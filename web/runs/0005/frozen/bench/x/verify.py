"""의뢰 원고로부터 전 조합을 다시 만들고 편집자 자료와 대조한다."""

import json
import re
from itertools import cycle, islice, product
from pathlib import Path

HERE = Path(__file__).parent


def require(condition, detail):
    if not condition:
        raise ValueError(detail)


def verify(request, facts, checks):
    for key in ("모임", "작품", "시점", "시작"):
        require(facts[key] in request, key)
    for phrase in (
        "휴대폰", "컴퓨터", "물고기 색, 머리가 보는 쪽, 끈 길이 순",
        "고리마다 끈 하나로 물고기 한 마리", "첫 자리부터 다시 달다가 봉이 끝나면 멈춰요",
        "한글로 읽을 수 있는 TXT", "색별로 물고기", "길이별로 끈", "맨 끝까지 자리마다",
    ):
        require(phrase in request, phrase)
    require(re.findall(r"모두 길이 (\d+)cm", request) == [str(facts["물고기_cm"])], "물고기 길이")
    rods = re.findall(r"(\d+)cm에 고리 (\d+)개", request)
    sizes = {size: int(n) for size, n in rods}
    require(len(rods) == len(sizes) == 3 and sizes == facts["봉별_고리"], "봉과 고리")
    require("10cm와 20cm 두 길이" in request, "준비하는 끈")

    symbols = facts["자리_기호"]
    inverse = {tuple(value): symbol for symbol, value in symbols.items()}
    valid = set(product(("청록", "주홍"), ("왼쪽", "오른쪽"), (10, 20)))
    require(len(symbols) == len(valid) and set(inverse) == valid, "자리 기호")
    require(all(len(code) == 1 for code in symbols), "기호 길이")

    patterns = {}
    for line in request.splitlines():
        if " · " not in line:
            continue
        name, raw = line.split(" · ")
        entries = []
        for text in raw.split(" / "):
            match = re.fullmatch(r"(청록|주홍) (왼쪽|오른쪽) (10|20)cm", text)
            require(match, text)
            color, facing, length = match.groups()
            entries.append((color, facing, int(length)))
        require(name not in patterns and len(entries) == 4, name)
        patterns[name] = entries
    encoded = {name: "".join(map(inverse.get, items)) for name, items in patterns.items()}
    require(len(patterns) == 4 and encoded == facts["반복"], "원고의 무늬 네 가지")

    expected = {}
    answers = []
    for (name, items), (size, n) in product(patterns.items(), sizes.items()):
        key = (name, int(size))
        row = list(islice(cycle(items), n))
        colors, _, lengths = zip(*row)
        sequence = "".join(map(inverse.get, row))
        counts = (colors.count("청록"), colors.count("주홍"), lengths.count(10), lengths.count(20))
        expected[key] = (sequence, *counts)
        if (n == 6 and row[1][:2] == ("주홍", "오른쪽") and row[2][:2] == ("주홍", "왼쪽")
                and min(lengths[1:3]) > lengths[0]):
            answers.append(list(key))

    seen = set()
    for name, size, *values in facts["결과"]:
        key = (name, size)
        require(key not in seen and expected.get(key) == tuple(values), key)
        seen.add(key)
    require(len(seen) == 12 and seen == expected.keys(), "조합 누락")
    require(answers == [facts["선택_질문_정답"]], "선택 질문의 유일한 답")

    recipient = tuple(facts["전달_질문_지정"])
    order, *counts = expected[recipient]
    actual = re.findall(r"^\| (\d+) \| (\S+) \| (\S+) \| (\d+)cm \|$", checks, re.M)
    target = [(str(i), color, direction, str(cm))
              for i, (color, direction, cm) in enumerate(map(symbols.get, order), 1)]
    require(actual == target, "전달 질문의 조립 표")
    require(f"**{recipient[0]} {recipient[1]}cm**" in checks, "전달할 파일")
    require(f"청록 {counts[0]}마리, 주홍 {counts[1]}마리, 10cm 끈 {counts[2]}개, 20cm 끈 {counts[3]}개" in checks,
            "전달 질문의 준비 수량")

    path = facts["복귀_경로"]
    require(path[0] == path[-1] == answers[0], "출발과 복귀")
    require(all(sum(x != y for x, y in zip(a, b)) == 1 for a, b in zip(path, path[1:])), "한 번에 한 조건")
    table = []
    for name, size in path:
        order, a, b, c, d = expected[name, size]
        table.append(f"| {name} | {size}cm | {order} | {a}, {b} | {c}, {d} |")
    require("\n".join(table) in checks, "복귀 경로 표")


if __name__ == "__main__":
    verify((HERE.parent.parent / "brief" / "x" / "request.txt").read_text(encoding="utf-8"),
           json.loads((HERE / "facts.json").read_text(encoding="utf-8")),
           (HERE / "checks.md").read_text(encoding="utf-8"))
    print("통과 — 무늬 4종 × 봉 3종, 12개 조합의 순서와 수량, 선택 답 1개, 전달 표와 복귀 경로")
