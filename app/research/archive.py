"""Verify closed comparisons and reconstruct untracked review copies from originals."""
import argparse
import hashlib
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import lab
from review_page import build_page


def verify(run: Path, rebuild=False):
    """Check historical artifacts without consulting mutable brief/bench/draft."""
    check = lab.check
    check(run.name.isascii() and run.name.isdecimal() and run.parent == lab.RUNS,
          "회차는 runs 아래의 숫자 폴더여야 합니다.")
    for path in (run.parent, run, run / "state.json", run / "frozen",
                 run / "before", run / "after", run / "pair", run / "compare.html"):
        check(not path.is_symlink(), f"심볼릭 링크 제외 • {path}")
    state = lab.read(run)
    check(state["id"] == run.name and state["stage"] == "closed", "종료된 회차만 확인합니다.")
    check(state["decision"] in ("adopt", "hold", "keep"), "무효 회차에는 복원을 적용하지 않습니다.")
    check(sorted(state["order"]) == ["after", "before"], "익명 순서 불일치")
    check(lab.review_hash(run) == state["review"], "검토 기록 불일치")
    private = "확인"
    keys = lab.PARTS + (("baseline",) if state["baseline"] else ())
    for key in keys:
        folder = run / "frozen" / key
        stamp = state["inputs"][key]
        if key == "bench" and not folder.exists() and not folder.is_symlink():
            private = "비공개 자료 없음 • 미검증"
            continue
        check(lab.signature(folder) == stamp, f"입력 불일치 • {key}")
    outputs = state["outputs"]
    dest = run / "pair"
    preview = run / "compare.html"
    if dest.exists():
        check(lab.signature(dest) == outputs["pair"], "기존 익명 사본이 다릅니다.")
    if preview.exists():
        check("preview" in state, "등록되지 않은 비교 페이지를 보존합니다.")
        lab.optional_preview(run, state)
    with TemporaryDirectory(dir=run) as tmp:
        base = Path(tmp) / run.name
        pair = base / "pair"
        for letter, side in zip("AB", state["order"]):
            for part in ("out", "views"):
                source = run / side / part
                stamp = outputs[f"{side}/{part}"]
                target = pair / letter / part
                # Empty folders do not survive git. Only an empty digest allows this.
                if part == "views" and not source.exists() and not source.is_symlink():
                    check(stamp == hashlib.sha256().hexdigest(), f"원본 화면 누락 • {side}")
                    target.mkdir(parents=True)
                    continue
                check(lab.signature(source, part == "out") == stamp, f"원본 불일치 • {source}")
                shutil.copytree(source, target)
        check(lab.signature(pair) == outputs["pair"], "재구성한 익명 사본 불일치")
        if "preview" in state:
            build_page(pair / "A/views", pair / "B/views", base / "compare.html")
            lab.optional_preview(base, state)
        if rebuild:
            if not dest.exists() and not dest.is_symlink():
                pair.rename(dest)
            if "preview" in state and not preview.exists() and not preview.is_symlink():
                (base / "compare.html").rename(preview)
    return private


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", help="회차 번호 (예: 0001)")
    parser.add_argument("--rebuild", action="store_true", help="검증된 사본이 없을 때만 복원")
    args = parser.parse_args()
    try:
        run = lab.RUNS / args.run
        result = verify(run, args.rebuild)
        print(f"{run.name} • 공개 원본·검토·익명 순서 일치 • 검토 계획 {result}")
        if args.rebuild:
            print(f"익명 검토 자료 • runs/{run.name}/pair")
    except (OSError, KeyError, ValueError, TypeError, shutil.Error) as error:
        sys.exit(f"보존 자료 확인 필요 • {error}")


if __name__ == "__main__":
    main()
