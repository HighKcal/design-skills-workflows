"""Prepare sequential questions for independent slide viewers, after lab.py pair.

Each agent receives one first file. This separates prompts, not access permissions.
The facilitator checks all material before assigning it to a viewer.
"""
import argparse
from pathlib import Path
import re
import sys

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools.render import local, order


FIRST = ("어떤 관계를 어떻게 이해했고 어느 순간이 왜 기억에 남았나요? 처음에 잘못 읽거나 "
         "망설인 곳, 다시 열고 싶은 장과 이유도 자유롭게 적으세요. 억지로 채우지 마세요.")
RECOMMEND = ("① 동료에게 가장 보여 주고 싶은 본문과 ② 설명하기 가장 까다로운 본문을 골라 주세요. 각 칸에 그 장면을 디자인 본보기로 권할지, 그때 무엇이 눈에 들어와 어떤 생각이나 느낌이 들었는지, 무엇을 바꾸면 그 효과가 사라질지 짧게 적어 주세요. 두 곳이 같으면 한 번만 쓰세요. 권할 곳이 없거나 따로 든 생각이 없어도 됩니다.")
RECALL = ("방금 권한 장면을 못 본 동료에게 눈이 어디에 머물거나 어디로 옮겨 가며 무엇을 새로 알게 됐는지 "
          "한 문장으로 말해 주세요. 새로 알게 된 게 없어도 좋습니다. 추천이 없으면 건너뜁니다.")
ROLES = {"elm": "A", "ash": "B", "lime": "AB", "oak": "BA"}


def steps(root, opening, questions, views, sides, lines=None):
    """Build a script without reading the version assignment or the grading key."""
    out = []
    for side in sides:
        out += [f"{side}의 {views[side]}만 차례로 한 장씩 봅니다. {FIRST}",
                RECOMMEND + " 화면을 다시 열지 마세요.", RECALL + " 다시 열거나 앞의 판단을 고치지 마세요."]
    out[0] = opening + "\n\n" + out[0]
    if len(sides) > 1:
        use = "상영" if lines else "전달"
        out.append(f"화면만 보고 가장 독창적인 안과 실제 {use}할 안을 각각 고릅니다. 한쪽, 둘 다, 어느 쪽도 "
                   "아님 중 자유롭게 고릅니다. 선택별로 무엇을 어떻게 배치한 덕인지와 잃는 점, 먼저 본 "
                   "작품의 영향을 구분합니다. 양쪽이면 각각 구체적으로 적습니다.")
    if lines:
        voice = "\n\n".join(f"{s} 발화문\n{lines[s]}" for s in sides)
        out.append("여기에서 대사를 읽습니다. 대사로 새로 안 내용과 진행 효과, 최종 상영 선택과 구체적인 "
                   "화면 근거를 덧붙입니다. 이전 선택은 고치지 마세요.\n\n" + voice)
    if len(sides) == 1:
        out.append("본인이 본 화면을 필요한 만큼 다시 열 수 있어요. 실제 다시 연 장과 직접 읽은 것, "
                   "계산하거나 추정한 내용을 구분해 답해 주세요.\n\n" + questions)
    else:
        out.append(f"이제 {root}/frozen/brief/request.md를 읽고 판단이 바뀌면 별도로 덧붙이세요.")
    return out


def view_range(folder):
    seq = order(local(folder / "out/deck.pptx"))
    if any(s["hidden"] for s in seq):
        raise ValueError("숨김 장이 있는 자료는 순서를 별도 검토하세요.")
    frames = [folder / "views" / f"{item['slide']:04d}.png" for item in seq]
    if any(not local(p).is_file() or not p.stat().st_size for p in frames):
        raise ValueError(f"보여 줄 화면이 누락되었습니다. {folder}")
    return f"{frames[0]}~{frames[-1].name}" if len(seq) > 1 else str(frames[0])


def prepare(number, folder, talk=False):
    if not re.fullmatch(r"[0-9]{4}", number):
        raise ValueError("네 자리 회차 번호가 필요합니다.")
    root = Path("runs") / number
    base = local(folder).relative_to(Path.cwd())
    if base.parts[0] != ".work" or len(base.parts) < 2:
        raise ValueError("검토 자료는 .work 하위 폴더에 둡니다.")

    def source(name):
        line = local(base / name).read_text(encoding="utf-8").strip()
        if not line:
            raise ValueError(f"내용을 확인하세요. {name}")
        return line

    context = source("context.txt")
    if "\n" in context:
        raise ValueError("첫 안내는 관람자가 먼저 아는 한 단락만 씁니다.")
    questions = source("ask.txt")
    voices = {s: source(f"{s}.txt") for s in "AB"} if talk else None
    views = {s: view_range(root / "pair" / s) for s in "AB"}
    dest = local(base / "steps").relative_to(Path.cwd())
    dest.mkdir()
    for reader, sides in ROLES.items():
        route = steps(root, context, questions, views, sides, voices)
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
            prompt = dest / f"{reader}.{index}"
            follow = (f"이 답을 저장한 후에만 다음 지시를 엽니다.\n{dest}/{reader}.{index+1}"
                      if index < len(route) else "이 답까지 저장한 뒤 마칩니다.")
            prompt.write_text(question + "\n\n" + follow + "\n", encoding="utf-8")
        print(sides, dest / f"{reader}.1", note)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("number")
    parser.add_argument("folder", type=Path, help="context.txt, ask.txt가 있는 새 .work 하위 경로")
    parser.add_argument("--talk", action="store_true", help="직접 확인한 A.txt, B.txt 대사 추가")
    opts = parser.parse_args()
    prepare(opts.number, opts.folder, opts.talk)
