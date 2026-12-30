"""Prepare four single-screen readings and two uninterrupted, opposite-order viewings."""
import argparse
from pathlib import Path
import re
import sys

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from PIL import Image
from tools.prepare_reading import CONTINUOUS, DELIVERY, RECALL, RECOMMEND, view_range
from tools.render import local, order


def single(image):
    return [
        f"{image}\n이 화면 한 장만 봅니다. 화면을 못 보는 동료가 그대로 따라 할 수 있게 한 번 읽는 법을 "
        "시작부터 끝까지 적어 주세요. 정하기 어려운 부분은 비워 둬도 됩니다.",
        "그렇게 읽은 화면상의 근거, 바꾼 것과 그대로 둔 것은 무엇인가요?",
        "방금 대목에서 목소리의 크기와 다음 소리를 시작할 때까지의 간격이 각각 어떻게 들릴지, "
        "모르겠는 부분이 있으면 함께 적어 주세요. 첫 답은 고치지 마세요.",
    ]


def comparison(root, sides, context, views, frames, ask, voices):
    out = []
    for side in sides:
        out += [
            f"{side}의 {views[side]}만 차례로 한 장씩 봅니다. {CONTINUOUS} "
            "맨 먼저 떠오른 본문 한 장을 못 본 친구에게 전해 주세요. 없으면 그냥 넘어갑니다. 화면을 다시 열지 마세요.",
            RECOMMEND + " 화면을 다시 열지 마세요.",
            RECALL + " 다시 열거나 앞의 판단을 고치지 마세요.",
            DELIVERY,
        ]
    out[0] = context + "\n\n" + out[0]
    use = "상영" if voices else "전달"
    for choice in ("가장 독창적인", f"실제 {use}할"):
        out.append(f"화면만 보고 {choice} 안을 고르세요. 한쪽, 둘 다, 어느 쪽도 아님 중 자유롭게 고릅니다. "
                   "무엇을 어떻게 배치한 덕인지와 잃는 점, 먼저 본 작품의 영향을 구분하세요. 다시 열지 마세요.")
    for n in frames:
        out.append(f"다시 열지 않고 두 편의 {n}장을 떠올려 주세요. {sides[0]}와 {sides[1]}에서 각각 "
                   "실제로 어떻게 읽을지 처음부터 끝까지 적어 주세요. 기억나지 않는 곳은 비워 두세요.")
    if voices:
        lines = "\n\n".join(f"{s} 발화문\n{voices[s]}" for s in sides)
        out.append("여기에서 대사를 읽습니다. 대사로 새로 안 내용과 진행 효과, 최종 상영 선택과 구체적인 "
                   "화면 근거를 덧붙입니다. 이전 선택은 고치지 마세요.\n\n" + lines)
    revisit = "\n".join(str(frames[n][s]) for s in sides for n in frames)
    out.append("이제 아래 화면만 차례로 한 장씩 다시 봅니다. 앞의 답은 그대로 두고 두 편에 각각 답해 주세요."
               f"\n\n{revisit}\n\n{ask}")
    out.append(f"이제 {root}/frozen/brief/request.md를 읽고 판단이 바뀌면 별도로 덧붙이세요.")
    return out


def write_route(dest, reader, route):
    note = dest / f"{reader}.md"
    route[0] = (
        f"총괄이 작업 범위와 Git, 재개 확인을 마쳤습니다. 독립 AI 관람자로 {note}에만 한국어로 "
        "짧게 씁니다. 각 단계가 끝나면 저장하고, 다음에는 기존 답을 보존한 채 추가합니다. "
        "기록에 로컬 경로와 작업 식별자를 쓰지 마세요. 예상 밖의 단서를 보았다면 기록하세요.\n"
        f"모든 명령은 {Path.cwd()} 작업 디렉터리 명시, /bin/bash login:false로 source tools/runtime.sh "
        "후 실행합니다. 지정한 자료 이외 읽기·쓰기, 다른 폴더 조사, Git, 외부, 설치, 추가 위임은 금지합니다. "
        "도구 호출 한 번에 tools.view_image로 화면을 한 장만 봅니다. 누락되거나 순서가 다르면 그 즉시 "
        "기록하고 중단합니다.\n\n" + route[0])
    for index, question in enumerate(route, 1):
        follow = (f"이 답을 저장한 후에만 다음 지시를 엽니다.\n{dest}/{reader}.{index+1}"
                  if index < len(route) else "이 답까지 저장한 뒤 마칩니다.")
        (dest / f"{reader}.{index}").write_text(question + "\n\n" + follow + "\n", encoding="utf-8")
    print(dest / f"{reader}.1", note)


def prepare(number, folder, first, second, talk=False):
    if not re.fullmatch(r"[0-9]{4}", number):
        raise ValueError("네 자리 회차 번호가 필요합니다.")
    if not 1 < first < second:
        raise ValueError("표지 다음의 서로 다른 두 본문을 순서대로 지정하세요.")
    root = Path("runs") / number
    base = local(folder).relative_to(Path.cwd())
    if base.parts[0] != ".work" or len(base.parts) < 2:
        raise ValueError("검토 자료는 .work 하위 폴더에 둡니다.")

    def source(name, paragraph=False):
        text = local(base / name).read_text(encoding="utf-8").strip()
        if not text or (paragraph and len(text.splitlines()) != 1):
            raise ValueError(f"문단을 확인하세요. {name}")
        return text

    context = source("context.txt", True)
    ask = source("ask.txt", True)
    voices = {s: source(f"{s}.txt") for s in "AB"} if talk else None
    frames = {first: {}, second: {}}
    views = {}
    for s in "AB":
        folder = root / "pair" / s
        views[s] = view_range(folder)
        slides = order(local(folder / "out/deck.pptx"))
        if second >= len(slides):
            raise ValueError("두 번호 모두 마지막 장 전의 본문이어야 합니다.")
        for slide in slides:
            n = slide["slide"]
            path = folder / f"views/{n:04d}.png"
            with Image.open(local(path), formats=["PNG"]) as image:
                image.verify()
            if n in frames:
                frames[n][s] = path

    dest = local(base / "steps").relative_to(Path.cwd())
    dest.mkdir()
    for n, readers in ((first, ("elm", "ash")), (second, ("yew", "fir"))):
        for reader, s in zip(readers, "AB"):
            image = dest / f"{reader}.png"
            image.write_bytes(frames[n][s].read_bytes())
            write_route(dest, reader, single(image))
    for reader, sides in (("lime", "AB"), ("oak", "BA")):
        write_route(dest, reader, comparison(root, sides, context, views, frames, ask, voices))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("number")
    parser.add_argument("folder", type=Path, help="context.txt, ask.txt가 있는 .work 하위 경로")
    parser.add_argument("first", type=int)
    parser.add_argument("second", type=int)
    parser.add_argument("--talk", action="store_true", help="두 편을 본 뒤에만 A.txt, B.txt 대사 추가")
    prepare(**vars(parser.parse_args()))
