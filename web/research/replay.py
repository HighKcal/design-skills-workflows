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
    "0002": {
        "journal1": ("사잇길 · 첫 비교", "그림을 보고 다음 글을 고르거나, 보류한 뒤 다른 글을 살펴보기 쉬운 쪽은 어디인가요?"),
        "journal2": ("사잇길 · 두 번째 비교", "그림을 보고 다음 글을 고르거나, 보류한 뒤 다른 글을 살펴보기 쉬운 쪽은 어디인가요?"),
        "stock1": ("Boltroom · 첫 비교", "담을 수 있는 범위를 알고, 하나를 뺀 뒤 원래 결과로 돌아오기 쉬운 쪽은 어디인가요?"),
        "stock2": ("Boltroom · 두 번째 비교", "담을 수 있는 범위를 알고, 하나를 뺀 뒤 원래 결과로 돌아오기 쉬운 쪽은 어디인가요?"),
    },
    "0003": {
        "theatre1": ("토요일의 서랍 · 첫 비교", "처음부터 가장 많이 자란 친구와 지금 제일 큰 친구를 어느 쪽에서 구별하기 쉽나요?"),
        "theatre2": ("토요일의 서랍 · 두 번째 비교", "처음부터 가장 많이 자란 친구와 지금 제일 큰 친구를 어느 쪽에서 구별하기 쉽나요?"),
        "fair1": ("Little Fold · 첫 비교", "지금 선택한 시각과 추천한 시각이 다를 때 어느 쪽에서 차이를 찾기 쉽나요?"),
        "fair2": ("Little Fold · 두 번째 비교", "지금 선택한 시각과 추천한 시각이 다를 때 어느 쪽에서 차이를 찾기 쉽나요?"),
    },
    "0004": {
        "story1": ("손가락으로 걷는 저녁 · 첫 비교", "끝 두 장에서 물에 비친 눈이 어떻게 다른지 어느 쪽에서 찾기 쉽나요?"),
        "story2": ("손가락으로 걷는 저녁 · 두 번째 비교", "산책할 장면을 바꾸고 이전 선택으로 돌아왔을 때 어느 쪽에서 확인하기 쉽나요?"),
        "objects1": ("Saturday paper cuts · 첫 비교", "사진에서 찾은 무늬와 수업지에 넣을 자료를 어느 쪽에서 맞춰 보기 쉽나요?"),
        "objects2": ("Saturday paper cuts · 두 번째 비교", "사진 한 장을 바꾸고 남아 있는 메모를 대조할 때 어느 쪽이 덜 헷갈리나요?"),
    },
    "0005": {
        "x1": ("헤엄집 · 첫 비교", "창가의 물고기 방향과 높이를 보고 무늬를 고를 때 어느 쪽에서 구별하기 쉽나요?"),
        "x2": ("헤엄집 · 두 번째 비교", "무늬를 바꾼 뒤 그림과 준비할 수량을 어느 쪽에서 대조하기 쉽나요?"),
        "y1": ("Hushwell Cases · 첫 비교", "무늬목 한 장에서 본 옹이와 띠가 완성한 뚜껑에서 어떻게 보일지 어느 쪽에서 짐작하기 쉽나요?"),
        "y2": ("Hushwell Cases · 두 번째 비교", "맞댈 변을 바꿨을 때 잎의 위치와 치수를 어느 쪽에서 함께 읽기 쉽나요?"),
    },
    "0006": {
        "x1": ("빨랫줄 바다 · 첫 비교", "함께 갈 사람이 만날 곳과 관람 순서를 어느 쪽에서 쉽게 짚을 수 있나요?"),
        "x2": ("빨랫줄 바다 · 두 번째 비교", "축제를 처음 본 뒤 길을 골랐을 때 어느 쪽에서 첫 공연과 마지막 공연을 짚기 쉽나요?"),
        "y1": ("Fenloop · 첫 비교", "꺼낼 장수와 첫 작업대에 남길 장수를 어느 쪽에서 대조하기 쉽나요?"),
        "y2": ("Fenloop · 두 번째 비교", "견본과 서랍 번호를 보고 어느 작업대로 갈지 어느 쪽에서 확인하기 쉽나요?"),
    },
    "0007": {
        "x1": ("들참 · 첫 비교", "장터에서 가방을 찾을 때 어느 쪽에서 새 무늬와 이름을 쉽게 연결할 수 있나요?"),
        "x2": ("들참 · 두 번째 비교", "이대로 받을 쪽지와 적용 후 받을 쪽지에 실릴 가방을 어느 쪽에서 구분하기 쉽나요?"),
        "y1": ("Heel Tap · 첫 비교", "두 부스에서 들릴 첫 소리와 반납할 기기를 어느 쪽에서 짚기 쉽나요?"),
        "y2": ("Heel Tap · 두 번째 비교", "트레이 수가 같아도 바뀌는 배정을 어느 쪽에서 알아보기 쉽나요?"),
    },
}


SELF_CAPTURE = {"0004", "0005", "0006", "0007"}


def check_script(identifier: str, task: str) -> tuple[str, ...]:
    if identifier in SELF_CAPTURE:
        return "capture.mjs", task
    if identifier in {"0002", "0003"}:
        return task[:-1] + ".mjs", task
    return (task + ".mjs",)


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
    # Later experiments take all their own views in one pass.
    if identifier not in SELF_CAPTURE:
        for side in ("before", "after"):
            for task in tasks:
                node("research/capture.mjs", run / side / "out" / task, output / side / "views" / task)
    for task in tasks:
        script, *selection = check_script(identifier, task)
        node(run / "checks" / script, *selection, "--quick", "--capture", "--replay", output.relative_to(lab.ROOT))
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
