"""Replay all four comparisons within each declared situation. See repeat.md.

The same comparison rule and priorities apply to all works and situations.
Each block must be coherent on its own. Never pool wins or invent hybrid inputs.
"""
import json
import sys

from lab import check
from research.priorities import named, unique
from research.repeat import assess


def names(values):
    return (isinstance(values, list) and values and
            all(isinstance(v, str) and v and v.strip() == v for v in values) and
            len(set(values)) == len(values))


def compare(mode, row):
    if mode == "pairs":
        return row  # Validated by repeat. Independent judgments need no scalar ranking.
    check(isinstance(row, list) and len(row) == 4 and
          all(type(x) is int and x >= 0 for x in row),
          "한 조건의 측정은 A1, A2, B1, B2의 음이 아닌 정수 네 개가 모두 필요합니다.")
    return "".join("=" if a == b else "A" if (a < b) == (mode == "less") else "B"
                   for a in row[:2] for b in row[2:])


def evaluate(data):
    check(isinstance(data, dict) and set(data) == {"plan", "cases"}, "plan과 cases가 필요합니다.")
    plan, cases = data["plan"], data["cases"]
    check(isinstance(plan, dict) and {"settings", "required", "goals"} <= plan.keys()
          <= {"settings", "required", "goals", "orders"}, "계획의 항목을 확인하세요.")
    settings, required, goals = plan["settings"], plan["required"], plan["goals"]
    check(names(settings) and names(required), "환경 및 필수조건은 중복 없는 이름 목록입니다.")
    check(named(goals) and all(v in ("pairs", "less", "more") for v in goals.values()),
          "각 항목의 비교 방법을 pairs, less, more 중에서 정합니다.")
    check(isinstance(cases, dict) and cases.keys() == set(settings), "계획과 측정한 환경이 다릅니다.")

    reports = {}
    for key in settings:
        record = cases[key]
        check(isinstance(record, dict) and set(record) == {"required", "values"} and
              isinstance(record["required"], dict) and record["required"].keys() == set(required) and
              isinstance(record["values"], dict) and record["values"].keys() == goals.keys(),
              f"환경별 필수조건과 비교 항목을 확인하세요 • {key}")
        differences = {goal: compare(mode, record["values"][goal]) for goal, mode in goals.items()}
        model = {"required": record["required"], "differences": differences}
        if "orders" in plan:
            model["orders"] = plan["orders"]
        reports[key] = {"differences": differences, **assess(model)}

    results = {report["result"] for report in reports.values()}
    if any(report["missing"] for report in reports.values()):
        result = "미검증"
    elif any(report["failed"] for report in reports.values()):
        result = "필수조건 미충족"
    elif len(results) == 1:
        result, = results
    else:
        result = "판단 유보"

    eligible = [report["if_all_pass"] for report in reports.values()]
    return {
        "result": result, "cases": reports,
        "if_all_pass": {
            "overall": sorted({d for r in eligible for d in r["overall"]}),
            "by_goal": {k: sorted({d for r in eligible for d in r["by_goal"][k]}) for k in goals},
        },
    }


if __name__ == "__main__":
    try:
        print(json.dumps(evaluate(json.load(sys.stdin, object_pairs_hook=unique)), ensure_ascii=False))
    except ValueError as exc:
        sys.exit(str(exc))
