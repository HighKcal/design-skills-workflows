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
DELIVERY = ("이 한 편만 받았다면 그대로 상영하거나 전달하겠습니까? 무엇을 보고 그렇게 판단했나요? "
            "조건 또는 꼭 고칠 곳이 있으면 적어 주세요. 첫 답은 바꾸지 마세요.")
EARLY = ("이대로 상영하거나 전달할지 먼저 짧게 쓰고, 첫인상과 가장 먼저 떠오른 본문을 남겨 주세요. "
         "잘못 읽거나 잠시 망설였던 곳이 있으면 함께 적으세요. 화면을 다시 열지 마세요.")
PREDICT = ("이 물건을 처음 손에 든다면 어디를 어떻게 해 보겠어요? 그 다음에는 무엇이 어떻게 될 것 "
           "같나요? 화면에서 본 것과 원래 알았거나 짐작한 점을 따로 적어 주세요. 모르겠어도 됩니다.")
OBSERVE = ("방금 눈으로 본 일을 순서대로 설명해 주세요. 첫 답과 같은 점과 달라진 점은 무엇인가요? "
           "그림에서 직접 보인 것, 글로 읽거나 짐작한 것을 구분하고 단서를 짚으세요. 여전히 모르는 것도 좋습니다.")
CONTINUOUS = "중간에 답을 쓰지 않고 한 편의 마지막 장까지 본 뒤에만 기록합니다."
ROLES = {"elm": "A", "ash": "B", "lime": "AB", "oak": "BA"}


def steps(root, opening, questions, views, sides, lines=None, *, turn=None, parts=None,
          later=None, original=None, action=None, point=None):
    """Build a script without reading the version assignment or the grading key."""
    if point is not None and action is None:
        raise ValueError("다시 짚는 질문은 동작 관람 뒤에만 받습니다.")
    if action is not None and (original is not None or turn is not None):
        raise ValueError("동작 관람과 편집 또는 전환 관람을 함께 쓸 수 없습니다.")
    if original is not None and turn is not None:
        raise ValueError("원본 대조는 첫 관람을 중단하지 않습니다.")
    out = []
    for index, side in enumerate(sides):
        if action is not None and len(sides) == 1:
            intro, demo, *end = parts[side]
            out.append(f"{side}의 {intro}만 차례로 한 장씩 봅니다. 여기에서 멈춥니다. {PREDICT}")
            out.append(f"이제 {demo}만 차례로 한 장씩 봅니다. 여기에서 멈춥니다. {OBSERVE}")
            if point is None:
                rest, = end
                out.append(f"이제 {rest}만 차례로 끝까지 한 장씩 봅니다. {EARLY}")
            else:
                beat, last = end
                out.append(f"이제 {beat}만 보고 멈춥니다. 직전과 달라진 점과 남아 있는 것이 "
                           "무엇인가요? 그림에서 본 것과 그 밖의 단서를 나눠 주세요.")
                out.append(f"이제 {last}만 봅니다. {EARLY}")
        elif turn is not None and len(sides) == 1:
            first, rest = parts[side]
            out.append(f"{side}의 {first}만 차례로 한 장씩 봅니다. 여기에서 멈춥니다. "
                       "방금 화면에서 무엇을 봤고 어떻게 이해했나요? 처음 읽은 것과 남은 의문을 "
                       "자유롭게 적어 주세요. 다음 장을 미리 열지 마세요.")
            out.append(f"이제 {rest}만 차례로 한 장씩 봅니다. 앞의 답은 그대로 둡니다. {FIRST}")
        else:
            out.append(f"{side}의 {views[side]}만 차례로 한 장씩 봅니다. {CONTINUOUS} "
                       f"{EARLY if original or action is not None else FIRST}")
        out += [RECOMMEND + " 화면을 다시 열지 마세요.", RECALL + " 다시 열거나 앞의 판단을 고치지 마세요."]
        if index == 0 and original is None and action is None:
            out.append(DELIVERY)
    out[0] = opening + "\n\n" + out[0]
    if len(sides) > 1:
        use = "상영" if lines else "전달"
        out.append(f"화면만 보고 가장 독창적인 안과 실제 {use}할 안을 각각 고릅니다. 한쪽, 둘 다, 어느 쪽도 "
                   "아님 중 자유롭게 고릅니다. 선택별로 무엇을 어떻게 배치한 덕인지와 잃는 점, 먼저 본 "
                   "작품의 영향을 구분합니다. 양쪽이면 각각 구체적으로 적습니다.")
    if turn is not None:
        select = ("본보기로 쓸 안을 고르세요. 한쪽, 둘 다, 어느 쪽도 아님 모두 가능합니다."
                  if len(sides) > 1 else "이 대목 자체를 본보기로 쓸지 적어 주세요.")
        out.append(f"다시 열지 않고, {turn-1}장에서 {turn}장으로 넘어간 순간을 떠올려 주세요. "
                   f"{select} 무엇을 보고 그렇게 느꼈나요? 어떤 점이 아쉽거나 잘 기억나지 않아도 좋습니다.")
    if action is not None:
        subject = "안별로 " if len(sides) > 1 else ""
        out.append(f"처음 답은 그대로 두고 {subject}그림만으로 직접 확인한 순서와 결과를 적으세요. "
                   "기억나는 장면의 단서를 짚고, 화면 글이나 짐작에 의존한 부분과 나눠 주세요. "
                   "모르거나 기억나지 않아도 됩니다. 다시 열지 마세요.")
    if lines:
        voice = "\n\n".join(f"{s} 발화문\n{lines[s]}" for s in sides)
        out.append("여기에서 대사를 읽습니다. 대사로 새로 안 내용과 진행 효과, 최종 상영 선택과 구체적인 "
                   "화면 근거를 덧붙입니다. 이전 선택은 고치지 마세요.\n\n" + voice)
    if len(sides) == 1:
        out.append("본인이 본 화면을 필요한 만큼 다시 열 수 있어요. 실제 다시 연 장과 직접 읽은 것, "
                   "계산하거나 추정한 내용을 구분해 답해 주세요.\n\n" + questions)
        if later:
            out.append("앞 답은 그대로 두고 새 의뢰에 답해 주세요. 다시 본 화면과 계산을 구별하세요.\n\n" + later)
    else:
        if original is not None:
            frames, original_lines = original
            out.append(f"이제 두 편의 편집 전 원본을 봅니다. {frames}만 차례로 한 장씩 봅니다. {CONTINUOUS} {EARLY}")
            script = ("원본 발화문도 읽으세요.\n\n" + original_lines + "\n\n") if lines else ""
            out.append(script + f"편집 전 원본, A, B 중 실제 {use}할 안을 골라 짧게 적습니다. "
                       "여럿 또는 아무것도 고르지 않아도 됩니다. 왜 그렇게 골랐나요?")
            out.append("먼저 좋아한 대목에서 원래도 있던 부분, 두 편이 똑같이 고친 곳, 각 편에서만 바뀐 곳을 "
                       "나눠 적으세요. 무엇을 더 잘할 수 있고 무엇은 잃었나요? 앞에서 본 세 편을 다시 열어 "
                       "확인해도 됩니다. 다시 본 장과 새로 알아낸 점을 구별하고 앞의 답은 고치지 마세요.")
    if point is not None:
        for side in sides:
            beat, last = parts[side][-2:]
            out.append(f"앞의 답은 그대로 둡니다. {side}의 {beat}와 {last}만 한 장씩 다시 봅니다. "
                       f"각 화면에서 직접 짚을 수 있는지, 다른 장을 기억하거나 말로 보태야 하는지 나눠 주세요.\n\n{point}")
    if len(sides) > 1:
        out.append(f"이제 {root}/frozen/brief/request.md를 읽고 판단이 바뀌면 별도로 덧붙이세요.")
    return out


def view_range(folder, *, turn=None, action=None, point=False):
    if point and action is None:
        raise ValueError("다시 짚는 질문은 동작 관람 뒤에만 받습니다.")
    seq = order(local(folder / "out/deck.pptx"))
    if any(s["hidden"] for s in seq):
        raise ValueError("숨김 장이 있는 자료는 순서를 별도 검토하세요.")
    frames = [folder / "views" / f"{item['slide']:04d}.png" for item in seq]
    if any(not local(p).is_file() or not p.stat().st_size for p in frames):
        raise ValueError(f"보여 줄 화면이 누락되었습니다. {folder}")

    def span(files):
        return f"{files[0]}~{files[-1].name}" if len(files) > 1 else str(files[0])

    if action is not None:
        if turn is not None or len(action) != 2 or not 1 <= action[0] < action[1] < len(frames):
            raise ValueError("동작 예상·관찰·마무리 세 구간이 각각 필요합니다.")
        first, second = action
        end = frames[second:]
        if point:
            if len(end) != 2:
                raise ValueError("다시 짚을 마지막 두 장이 필요합니다.")
            return span(frames[:first]), span(frames[first:second]), *map(str, end)
        return span(frames[:first]), span(frames[first:second]), span(end)
    if turn is None:
        return span(frames)
    if not 2 <= turn < len(frames):
        raise ValueError("앞뒤 장이 있는 본문만 지정하세요.")
    return span(frames[:turn]), span(frames[turn:])


def prepare(number, folder, talk=False, turn=None, *, edit=False, action=None, point=False):
    if point and action is None:
        raise ValueError("다시 짚는 질문은 동작 관람 뒤에만 받습니다.")
    if action is not None and (edit or turn is not None):
        raise ValueError("동작 관람과 편집 또는 전환 관람을 함께 쓸 수 없습니다.")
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
    parts = None
    if turn is not None or action is not None:
        parts = {s: view_range(root / "pair" / s, turn=turn, action=action, point=point) for s in "AB"}
    later = source("later.txt") if (base / "later.txt").is_file() else None
    original = None
    if edit:
        original_dir = base / "source"
        deck = local(original_dir / "out/deck.pptx")
        if deck.read_bytes() != local(root / "frozen/brief/base.pptx").read_bytes():
            raise ValueError("편집 전 자료가 동결한 원본과 다릅니다.")
        original = (view_range(original_dir), source("source.txt") if talk else None)
    dest = local(base / "steps").relative_to(Path.cwd())
    roles = {**ROLES, "yew": "A", "fir": "B"} if action is not None else ROLES
    followup = source("point.txt") if point else None
    routes = {reader: steps(root, context, questions, views, sides, voices,
                            turn=turn, parts=parts, later=later, original=original, action=action, point=followup)
              for reader, sides in roles.items()}
    dest.mkdir()
    for reader, sides in roles.items():
        route = routes[reader]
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
    parser.add_argument("--turn", type=int, help="단독 독자만 여기서 멈춘 뒤 계속. 감상 뒤 이 장으로의 전환을 확인")
    parser.add_argument("--edit", action="store_true", help="두 편을 다 본 비교자에게만 원본도 제공")
    parser.add_argument("--action", nargs=2, type=int, metavar=("PREDICT", "OBSERVE"),
                        help="단독 독자만 예상 직후와 관찰 직후 멈출 두 장 번호")
    parser.add_argument("--point", action="store_true", help="끝 두 장을 나눠 보고 선택 뒤 point.txt로 다시 확인")
    opts = parser.parse_args()
    prepare(opts.number, opts.folder, opts.talk, opts.turn, edit=opts.edit, action=opts.action, point=opts.point)
