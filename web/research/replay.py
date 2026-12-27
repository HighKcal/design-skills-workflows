"""Create fresh, task-specific review pages from a closed comparison. Run under web/."""

import argparse
from pathlib import Path
import subprocess
import sys
import tempfile

import lab
from review_page import build_page
from .history import verify_closed


QUESTIONS = {
    "0001": {
        "cinema": ("파랑극장", "작품을 먼저 고를 때와 시간이 정해져 있을 때 각각 어느 쪽이 덜 헷갈리나요?"),
        "print": ("두겹인쇄소", "두 견적을 비교할 때 어느 쪽에서 이전 금액을 다시 찾기 쉬웠나요?"),
    },
}


def verify(identifier: str) -> Path:
    lab.check(identifier in QUESTIONS, "등록된 재현 절차가 필요합니다.")
    previous = lab.ROOT / "seed" if (lab.ROOT / "seed").exists() else None
    for run in lab.paths():
        previous = verify_closed(run, previous)
        if run.name == identifier:
            lab.check(lab.read(run)["decision"] != "invalid", "무효 비교의 화면은 재현하지 않습니다.")
            return run
    raise ValueError("원본 회차를 찾을 수 없습니다.")


def workspace(identifier: str) -> Path:
    folder = lab.ROOT
    for name in ("work", "replays"):
        folder = folder / name
        lab.check(not folder.is_symlink(), "재현 경로에는 링크를 쓸 수 없습니다.")
        folder.mkdir(exist_ok=True)
        lab.check(folder.is_dir() and folder.resolve() == folder, "웹 전용 재현 폴더가 필요합니다.")
    return Path(tempfile.mkdtemp(prefix=identifier + "-", dir=folder))


def node(*arguments: str | Path) -> None:
    subprocess.run(["./with-env", "node", *arguments], cwd=lab.ROOT, stdout=subprocess.DEVNULL, check=True)


def render(identifier: str) -> Path:
    run = verify(identifier)
    output = workspace(identifier)
    print("새 렌더링 •", output.relative_to(lab.ROOT), flush=True)
    tasks = QUESTIONS[identifier]
    for side in ("before", "after"):
        for task in tasks:
            node("research/capture.mjs", run / side / "out" / task, output / side / "views" / task)
    for task in tasks:
        node(run / "checks" / (task + ".mjs"), "--quick", "--capture", "--replay", output.relative_to(lab.ROOT))
    node("research/check-views.mjs", output.relative_to(lab.ROOT))
    verify(identifier)
    order = lab.read(run)["order"]
    for task, (title, question) in tasks.items():
        first, second = (output / side / "views" / task for side in order)
        review = output / (task + ".html")
        build_page(first, second, review, title=title + " · 새 렌더링", question=question)
        print(review.relative_to(lab.ROOT))
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("identifier", choices=QUESTIONS)
    try:
        render(parser.parse_args().identifier)
    except (KeyError, ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"재현 확인 필요 • {error}")
