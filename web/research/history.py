"""Read-only checks for public experiment records, independent of local screenshots."""

from pathlib import Path
import sys

import lab


def verify_closed(run: Path, previous: Path | None) -> Path | None:
    """Check the portable evidence. A failed attempt never becomes the baseline."""
    state = lab.read(run)
    lab.check(state["id"] == run.name and state["stage"] == "closed", f"{run} • 종료 상태 확인")
    decision = state["decision"]
    lab.check(decision in ("adopt", "keep", "hold", "invalid"), f"{run} • 결정 확인")
    lab.check(state["reason"].strip() and state["next"].strip(), f"{run} • 판정 근거 필요")
    if decision == "invalid":
        return previous
    expected = str(previous.relative_to(lab.ROOT)) if previous else None
    lab.check(state["baseline"] == expected, f"{run} • 이전 채택본과 기준 불일치")
    inputs = set(lab.PARTS) | ({"baseline"} if previous else set())
    lab.check(set(state["inputs"]) == inputs, f"{run} • 입력 누락")
    for part, digest in state["inputs"].items():
        lab.check(lab.signature(run / "frozen" / part) == digest, f"{run} • 입력 변경 {part}")
    if previous:
        lab.check(lab.signature(previous) == state["inputs"]["baseline"], f"{run} • 기준 내용 불일치")
    lab.check_receipt(state)
    lab.check(sorted(state["order"]) == ["after", "before"], f"{run} • 배정 확인")
    for side in state["order"]:
        part = f"{side}/out"
        lab.check(lab.signature(run / part) == state["outputs"][part], f"{run} • 결과 변경 {part}")
    lab.check(lab.review_hash(run) == state["review"], f"{run} • 공개 전 검토 변경")
    if decision == "adopt":
        export = lab.ROOT / "exports" / run.name
        lab.check(lab.signature(export) == state["inputs"]["draft"], f"{run} • 내보내기 내용 불일치")
        return run / "frozen/draft"
    return previous


def main():
    previous = lab.ROOT / "seed" if (lab.ROOT / "seed").exists() else None
    for run in lab.paths():
        state = lab.read(run)
        if state["stage"] != "closed":
            print(run.name, "진행 중 • python3 lab.py status에서 확인")
            continue
        previous = verify_closed(run, previous)
        result = "비교 불성립, 내용 검사 제외" if state["decision"] == "invalid" else "공개 자료 일치"
        print(run.name, state["decision"], result)
    print("현재 기준", previous.relative_to(lab.ROOT) if previous else "개발 중인 스킬 미사용")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError) as error:
        sys.exit(f"이력 확인 필요 • {error}")
