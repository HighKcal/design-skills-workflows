"""닫힌 회차의 보존 자료를 state.json에 기록된 해시와 대조합니다."""
import argparse
from pathlib import Path
import re
import sys

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import lab


def local(base, name):
    """Check each component, including a dangling link in an optional path."""
    for part in Path(name).parts:
        base = base / part
        lab.check(not base.is_symlink(), f"심볼릭 링크 제외 • {base}")
    return base


def number(run_id):
    lab.check(re.fullmatch(r"[0-9]{4,}", run_id), "회차 번호 필요 • 예: 0001")
    value = int(run_id)
    lab.check(value > 0 and run_id == f"{value:04d}", "회차 번호 오류 • 예: 0001")
    return value


def check_pair(path, order, outputs):
    for letter, side in zip("AB", order):
        for part in ("out", "views"):
            copy = local(path, f"{letter}/{part}")
            lab.check(lab.signature(copy, part == "out") == outputs[f"{side}/{part}"],
                      f"order 불일치 • pair/{letter}/{part}")


def audit(run_id, root=lab.ROOT):
    """Return verified items and explicit gaps. Never consult live inputs."""
    current = number(run_id)
    run = local(root, f"runs/{run_id}")
    lab.check(local(run, "state.json").is_file(), "state.json 파일 필요")
    state = lab.read(run)
    lab.check(isinstance(state, dict) and state.get("id") == run_id
              and state.get("stage") == "closed", "해당 번호의 닫힌 회차가 필요합니다.")
    decision = state.get("decision")
    lab.check(decision in ("adopt", "keep", "hold", "invalid"), "decision 기록 오류")
    invalid = decision == "invalid"
    checked, skipped = [], []

    names = set(lab.PARTS)
    baseline = state.get("baseline")
    if baseline is not None:
        if baseline != "seed":
            match = isinstance(baseline, str) and re.fullmatch(r"runs/([0-9]+)/frozen/draft", baseline)
            lab.check(match and number(match[1]) < current, "baseline 경로 오류")
        names.add("baseline")
    inputs = state.get("inputs")
    lab.check(isinstance(inputs, dict) and set(inputs) == names, "inputs 기록 오류")
    lab.check({p.name for p in local(run, "frozen").iterdir()} == names, "frozen 구성 오류")
    for name in sorted(names):
        label = f"frozen/{name}"
        lab.check(lab.signature(local(run, label)) == inputs[name], f"해시 불일치 • {label}")
        checked.append(label)

    # invalid can close directly from making (no pair) or reviewing (no reveal).
    keys = ("before/out", "after/out", "before/views", "after/views", "pair")
    if invalid and "outputs" not in state:
        lab.check(not {"order", "review", "preview"}.intersection(state), "outputs 기록 누락")
        skipped.extend(f"{key} (해시 기록 없음)" for key in (*keys, "compare.html", "review.md"))
        return checked, skipped

    outputs = state.get("outputs")
    order = state.get("order")
    lab.check(isinstance(outputs, dict) and set(outputs) == set(keys), "outputs 기록 오류")
    lab.check(order in (["before", "after"], ["after", "before"]), "order 기록 오류")
    for key in (*keys, "compare.html"):
        path = local(run, key)
        preview = key == "compare.html"
        if preview and "preview" not in state:
            lab.check(not path.exists(), "compare.html 해시 기록 누락")
            skipped.append("compare.html (해시 기록 없음)")
            continue
        stamp = state["preview"] if preview else outputs[key]
        lab.check(isinstance(stamp, str) and re.fullmatch("[a-f0-9]{64}", stamp),
                  f"해시 형식 오류 • {key}")
        if not key.endswith("/out") and not path.exists():
            skipped.append(f"{key} (로컬 자료 없음)")
            continue
        if preview:
            lab.optional_preview(run, state)
        else:
            lab.check(lab.signature(path, not key.endswith("/views")) == stamp,
                      f"해시 불일치 • {key}")
            if key == "pair":
                check_pair(path, order, outputs)
        checked.append(key)

    if "review" in state or not invalid:
        local(run, "review.md")
        lab.check(lab.review_hash(run) == state.get("review"), "해시 불일치 • review.md")
        checked.append("review.md")
    else:
        skipped.append("review.md (해시 기록 없음)")
    if decision == "adopt":
        label = f"exports/{run_id}"
        lab.check(lab.signature(local(root, label)) == inputs["draft"], f"해시 불일치 • {label}")
        checked.append(label)
    return checked, skipped


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_id", help="예: 0001")
    checked, skipped = audit(parser.parse_args().run_id)
    print(f"해시 확인 {len(checked)}건 •", ", ".join(checked))
    for gap in skipped:
        print("미검증 •", gap)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        sys.exit(f"검증 실패 • {error}")
