"""Diagnose one fixed question across two pairs of opposite-order readings.

Records are sorted by initial order, then by repeat or by final presentation
order (AB before BA). Never merge these into a design score.
"""
import argparse
from pathlib import Path
import sys

from lab import check
from research.firstlook import paired


def pattern(answers, *, replay):
    """AB1 AB2 BA1 BA2, or AB/AB AB/BA BA/AB BA/BA with replay."""
    check(isinstance(answers, str) and len(answers) == 4 and
          set(answers) <= set("AB=?"), "A, B, =, ? 네 자리 확인")
    if "?" in answers or "=" in answers:
        return "동률 또는 미확인 포함"
    if len(set(answers)) == 1:
        return f"제품 {answers[0]}와 일치"
    if answers in ("AABB", "BBAA"):
        position = "앞" if answers == "AABB" else "뒤"
        return f"최초 {position} 위치와 일치"
    if not replay:
        return "같은 순서에서도 선택이 달라짐"
    if answers in ("ABAB", "BABA"):
        position = "앞" if answers == "ABAB" else "뒤"
        return f"재제시 {position} 위치와 일치"
    return "제품이나 한 위치로 설명되지 않음"


def inspect(left, right, other_left, other_right):
    trials = []
    for a, b in ((left, right), (other_left, other_right)):
        records, identical = paired(a, b)
        check(not identical, "동일 화면으로 제품 차이를 진단할 수 없습니다.")
        trials.append(sorted(records, key=lambda item: item[0]["order"]))
    x, y = (trial[0][0] for trial in trials)
    check(x["group"] != y["group"] and x["frames"] == y["frames"]
          and x.get("later") == y.get("later") and x.get("goal") == y.get("goal"),
          "독립 배정과 동일 자료·목표 확인")
    modes = (x.get("revisit"), y.get("revisit"))
    check(modes in ((None, None), ("same", "reverse")), "두 반복 또는 정방향·역방향 재제시 순으로 입력")
    codes = {"A": "A", "B": "B", "tie": "=", "unknown": "?"}
    replay = modes[0] is not None
    # With BA first, the reversed replay gives the earlier AB column.
    first, second = trials
    ordered = (first[0], second[0], second[1], first[1]) if replay else (
        first[0], second[0], first[1], second[1])
    answers = "".join(codes[answer] for _, answer in ordered)
    return answers, pattern(answers, replay=replay)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folders", type=Path, nargs=4)
    try:
        print(*inspect(*parser.parse_args().folders))
    except (KeyError, OSError, ValueError) as error:
        sys.exit(f"위치 대조 확인 • {error}")


if __name__ == "__main__":
    main()
