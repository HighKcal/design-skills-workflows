"""Check recorded metadata-only categorisations. Does not launch a skill."""
from collections import Counter
import json
from pathlib import Path

from lab import check

DATA = Path(__file__).parent / "routing"


def evaluate(requests, expected, decisions):
    ids = {str(item["id"]) for item in requests}
    check(ids and len(requests) == len(ids), "요청이 비거나 중복됐습니다.")
    check(ids == set(expected) == set(decisions), "누락되거나 예상 밖의 요청이 있습니다.")
    counts, differences = Counter(), []
    for item in requests:
        key = str(item["id"])
        truth, actual = expected[key]["label"], decisions[key]
        check(truth in ("yes", "no", "gray") and actual in ("yes", "no"), "판정 표기 확인")
        counts[truth, actual] += 1
        if truth != "gray" and truth != actual:
            differences.append(key)
    return counts, differences


def main():
    requests, expected, observations = [
        json.loads((DATA / (file + ".json")).read_text(encoding="utf-8"))
        for file in ("requests", "expected", "observations")]
    for version, record in observations.items():
        counts, mistakes = evaluate(requests, expected, record["decisions"])
        print(version, "필요할 때 선택", counts["yes", "yes"], "누락", counts["yes", "no"],
              "불필요할 때 제외", counts["no", "no"], "과잉", counts["no", "yes"],
              "보류군 선택·제외", counts["gray", "yes"], counts["gray", "no"],
              "명확한 불일치", mistakes)


if __name__ == "__main__":
    main()
