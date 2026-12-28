"""Check whether a comparison depends on unresolved evidence or the order of goals.

Read a predeclared decision model as JSON on stdin. This script neither grades
screens nor selects or exports a skill. See priorities.md for examples.
"""
import json
import sys

from lab import check


def unique(pairs):
    result = dict(pairs)
    check(len(result) == len(pairs), "JSON에 같은 항목이 반복됐습니다.")
    return result


def named(data):
    return (isinstance(data, dict) and data and all(
        isinstance(name, str) and name.strip() and name == name.strip() for name in data))


def possible(differences):
    # Consider a fixed order until the first *known* advantage. A missing
    # comparison could favor either side or tie, so the rest is still reachable.
    found = set()
    for d in differences:
        if d == "?":
            found.update("AB")
        elif d != "=":
            found.add(d)
            return found
    return found | {"="}


def check_orders(orders, evidence):
    check(isinstance(orders, list) and orders and all(
          isinstance(order, list) and len(order) == len(evidence)
          and all(isinstance(v, str) for v in order) and set(order) == evidence.keys()
          for order in orders), "우선순위별로 모든 비교 항목을 한 번씩 적어야 합니다.")
    check(len({tuple(order) for order in orders}) == len(orders), "중복된 순서입니다.")


def assess(data):
    check(isinstance(data, dict) and {"required", "differences"} <= data.keys()
          <= {"required", "differences", "orders"}, "required, differences, 선택 항목 orders 확인")
    required = data["required"]
    evidence = data["differences"]
    check(named(required) and all(isinstance(r, list) and len(r) == 2 and
          all(x in ("pass", "fail", "?") for x in r) for r in required.values()),
          "필수조건마다 A, B 두 상태가 필요합니다.")
    check(named(evidence) and all(v in ("A", "B", "=", "?") for v in evidence.values()),
          "각 비교는 A, B, =, ? 중 하나여야 합니다.")
    # With no priority information every order must be possible. Do not
    # enumerate n! permutations. Any non-tie may go first, and only an order
    # with no definite difference can end in equality.
    if "orders" not in data:
        known = set(evidence.values()) & {"A", "B"}
        choices = set(known)
        if "?" in evidence.values():
            choices.update("AB")
        if not known:
            choices.add("=")
    else:
        orders = data["orders"]
        check_orders(orders, evidence)
        choices = set().union(*(possible(evidence[key] for key in order) for order in orders))

    missing = {key: [name for name, row in required.items() if row[i] == "?"]
               for i, key in enumerate("AB")}
    failed = {key: [name for name, row in required.items() if row[i] == "fail"]
              for i, key in enumerate("AB")}
    unresolved = [name for name, d in evidence.items() if d == "?"]
    # Missing required evidence always stays open. Never promote on a skip.
    if any(missing.values()):
        result = "미검증"
    elif failed["A"] and failed["B"]:
        result = "양쪽 미충족"
    elif failed["A"] or failed["B"]:
        result = "B만 충족" if failed["A"] else "A만 충족"
    elif len(choices) != 1:
        result = "판단 유보"
    else:
        pick, = choices
        result = "차이 없음" if pick == "=" else pick + " 우세"
    return {"result": result, "missing": missing, "failed": failed, "unresolved": unresolved,
            "if_both_eligible": sorted(choices)}


if __name__ == "__main__":
    try:
        print(json.dumps(assess(json.load(sys.stdin, object_pairs_hook=unique)), ensure_ascii=False))
    except ValueError as exc:
        sys.exit(str(exc))
