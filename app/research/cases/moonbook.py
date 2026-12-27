"""Extra workshop paths for the finished illustrated Android example."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

from lab import check
from research.android.run import run
from research.cases.moon import (LAYOUTS, ORIGINAL, SMALL, WIDE, diagnose, expect, page_mode,
                                 rewrite, same, scene, shot, tap, utf16)
from research.cases.panels import find_phrase, line_parts, lines_in_view


SOURCE = Path("examples/moonbook/MainActivity.java")
PHONE, _ = LAYOUTS["book"]


def field(folder, name, text, bounds):
    node, = [n for n in scene(folder, name)["views"] if "selection" in n]
    check(node["text"] == text, f"Unexpected text at {name}")
    check(node["focus"] and node["selection"] == bounds,
          f"Focus or selection at {name} • {node['selection']}, expected {bounds}")
    return node


def button(folder, name, label):
    controls = scene(folder, name)["views"]
    node, = [n for n in controls if n.get("label") == label and n["clickable"]]
    check(node["intersects"], f"No intersection • {name} {label}")
    return node


def correction(folder, *, resources=None):
    first = "달이 뜨면\n"
    composed = first + "나는 "
    spoken = composed + "말할게."
    replacement = "잠들게."
    last = "안녕\n" + replacement
    bounds = [utf16(spoken), utf16(first)]
    actions = [
        *rewrite(PHONE, ORIGINAL, composed), {"compose": "마"}, shot("partial"),
        tap(PHONE.back), shot("ask"), {"recreate": True}, shot("back"),
        tap((85, 680)), shot("resume"), {"commit": "말할게."}, shot("spoken"),
        {"select": bounds}, shot("reverse"), tap(PHONE.back), shot("repeat"),
        {"key": "ESCAPE"}, shot("escaped"), {"commit": replacement}, shot("corrected"),
        {"wait": 1000}, shot("late"), {"select": [0, utf16(first)-1]}, {"commit": "안녕"},
        shot("prefix"), {"select": [0, utf16(last)]}, {"commit": ""}, shot("empty"),
        tap(PHONE.read), shot("blocked"), {"commit": " \n "}, shot("spaces"),
        {"select": [0, 3]}, {"commit": last}, tap(PHONE.read), shot("ready"),
    ]
    run(SOURCE, folder, *SMALL, actions, resources=resources)
    for name in ("ask", "back", "repeat"):
        expect(folder, name, 0, 0, ORIGINAL, edit=False, confirming=True)
    same(folder, "ask", "back", "repeat")
    for name in ("partial", "resume"):
        node = field(folder, name, composed + "마", [utf16(composed)+1]*2)
        check(node["composing"] == [utf16(composed), utf16(composed)+1], "Composing span lost")
    final = field(folder, "spoken", spoken, [utf16(spoken)]*2)
    check(final["composing"] == [-1, -1], "Still composing")
    for name in ("reverse", "escaped"):
        field(folder, name, spoken, bounds)
    for name in ("corrected", "late"):
        field(folder, name, first + replacement, [utf16(first + replacement)]*2)
    field(folder, "prefix", last, [2, 2])
    for name, phrase in [("empty", ""), ("blocked", ""), ("spaces", " \n ")]:
        field(folder, name, phrase, [utf16(phrase)]*2)
        check(not button(folder, name, "함께 보기")["enabled"], "Blank scene permitted")
    expect(folder, "ready", 0, 0, last, edit=False)
    print("Recreate while asking, resume composition, reverse, Escape, replace, block blank")


def keyboard(folder, *, resources=None):
    tab, enter = {"key": "TAB"}, {"key": "ENTER"}
    words = "한 잔 마실래?"
    actions = [
        shot("start"), tab, shot("first"), tab, shot("second"), enter, shot("owl"),
        tab, tab, tab, shot("fifth"), enter, shot("cup"), tab, tab, shot("field"),
        {"select": [0, utf16(ORIGINAL)]}, {"commit": words}, tab, shot("previous"),
        tab, shot("show"), enter, shot("read"), tap((120, 288)), tap((120, 288)),
        shot("point"), tab, enter, shot("again"),
    ]
    run(SOURCE, folder, *SMALL, actions, resources=resources)
    for name, label in [("first", "토끼"), ("second", "부엉이"), ("fifth", "찻잔"),
                        ("previous", "이전 장면"), ("show", "함께 보기")]:
        check(button(folder, name, label)["focus"], f"Tab missed {label}")
    expect(folder, "owl", 1, 0, ORIGINAL, edit=True)
    expect(folder, "cup", 1, 1, ORIGINAL, edit=True)
    field(folder, "field", ORIGINAL, [utf16(ORIGINAL)]*2)
    for name in ("read", "point"):
        expect(folder, name, 1, 1, words, edit=False)
    same(folder, "read", "point")
    expect(folder, "again", 1, 1, words, edit=True)
    print("Tab, Enter, real focus, completed art insensitive to pointing")


def enlarged(folder, *, resources=None):
    diagnose(SOURCE, folder, "book", resources=resources)
    for name in ("reverse", "reloaded", "wide"):
        field(folder, name, "밤이 오면\n너에게 말할게.", [11, 7])
    for name in ("large", "bottom"):
        check(button(folder, name, "함께 보기")["enabled"], "Hidden action")
        field(folder, name, "밤이 오면\n너와 함께 할게.", [12, 12])
    for label in ("줄무늬\n베개", "꽃\n한 송이"):
        caption, = find_phrase(scene(folder, "bottom"), label, editing=False)
        check(caption["lines"] == 2 and lines_in_view(caption), "Large label clipping")
    print("Reverse selection followed by recreation, rotation and larger type")


VERSE = "\n".join(["같이 눈을 감고", "초록 별 하나", "노란 별 둘", "", "또 하나 세면",
                   "달이 숨을 쉬고", "나도 따라 숨 쉬고", "토끼도 따라서", "코오 잠들어."])


def edge(folder, *, resources=None):
    # NoActionBar with compiled resources. The legacy host inserts 56 extra pixels.
    fit = 714 if resources else 770
    blank = VERSE + "\n\n "
    actions = [
        *rewrite(PHONE, ORIGINAL, VERSE), tap(PHONE.read), shot("first"),
        {"resize": [360, fit-1]}, shot("clipped"),
        {"resize": [360, fit]}, shot("fit"),
        {"resize": [360, fit+6]}, shot("inset"),
        tap((180, fit-40)), {"resize": list(SMALL)}, shot("editor"),
        *rewrite(PHONE, VERSE, blank), tap(PHONE.read), {"resize": [360, fit+6]},
        shot("blank"), tap((180, fit-40)), shot("original"),
    ]
    run(SOURCE, folder, *SMALL, actions, resources=resources)
    for name in ("clipped", "fit", "inset", "blank"):
        data = scene(folder, name)
        check(page_mode(data) == "read", name)
        line, = find_phrase(data, blank if name == "blank" else VERSE, editing=False)
        check(line["lastLineInView"] == (name in ("fit", "inset")), "Line geometry")
        if name == "clipped":
            check(line["lastBaselineInView"], "Expected only the bottom of the line to be clipped")
        labels = [n.get("label") for n in data["views"] if n["clickable"]]
        check(("더 읽기" in labels) == (name == "clipped"), "Offered padding as text")
        check("맨 위로" not in labels, "Offered return at top")
    field, = [v for v in scene(folder, "original")["views"] if "selection" in v]
    check(field["text"] == blank, "Trimmed the original")
    print("One-pixel line boundary, bottom padding and trailing blank lines")


def longer(folder, *, resources=None):
    words = VERSE.replace("코오 잠들어.", "풀벌레도 따라서\n까만 숲도 따라서\n코오 잠들어.")
    actions = [
        *rewrite(PHONE, ORIGINAL, words), shot("long"), tap(PHONE.read), shot("begin"),
        tap((95, 672)), shot("next"), tap((95, 672)), shot("top"),
        {"swipe": [190, 525, 190, 150]}, shot("last"), {"recreate": True}, shot("resume"),
        {"resize": list(WIDE)}, shot("wide"), {"resize": [320, 568]}, shot("small"),
        {"swipe": [170, 435, 170, 96]}, shot("end"), tap((214, 514)), shot("edit"),
    ]
    run(SOURCE, folder, *SMALL, actions, resources=resources)
    for name in ("begin", "next", "top", "last", "resume", "wide", "small", "end"):
        data = scene(folder, name)
        check(page_mode(data) == "read", "Left story early")
        label, = find_phrase(data, words, editing=False)
        if name in ("next", "last", "resume", "end"):
            check(lines_in_view(label) is True, f"Cannot read last line • {name}")
        button(folder, name, "장면 고치기")
    for name in ("begin", "top", "small"):
        button(folder, name, "더 읽기")
    for name in ("next", "last", "resume", "end"):
        button(folder, name, "맨 위로")
    same(folder, "begin", "top")
    same(folder, "next", "last", "resume")
    check(page_mode(scene(folder, "edit")) == "edit", "Cannot start next page")
    print("Long story, last line after scrolling and recreation, 320×568 return")


def wrapping(folder, *, resources=None):
    # The first ten sentences were provided independently, before choosing the fix.
    sayings = [
        "달아, 오늘은 내가 곁에 있을게.",
        "내 손바닥에 잠깐 누워서 눈을 감아 봐.",
        "달아, 오늘 밤은 내가 동화책을 읽어 줄게.",
        "내 베개에 누워서 잠깐 눈을 감아 봐.",
        "집에 갈 때까지 같이 걸어 줄게.",
        "따뜻한 차를 마시면 잠이 잘 올 거야.",
        "내가 만든 달콤한 꿀차를 한 모금 마셔 봐.",
        "아무도 모르는 비밀을 하나 말해 줄까?",
        "꽃 향기를 맡고 푹 자면 좋겠어.",
        "우리가 오늘 밤 같이 부를 노래를 지어 줄게.",
        "달빛을 모아서 하얀 꽃잎 위에 살며시 얹어 줄게.",
        "우리가 심은 작은 나무 그늘에서 잠들어도 돼.",
        "별 하나🌙\n\n지붕 위에 쉬어 가자.",
    ]
    actions = []
    old = ORIGINAL
    for i, words in enumerate(sayings):
        actions.extend([*rewrite(PHONE, old, words), tap(PHONE.read), shot(f"say{i}"),
                        tap(PHONE.edit), shot(f"edit{i}")])
        old = words
    actions.extend([*rewrite(PHONE, old, "고치는 중"), tap(PHONE.back), shot("preview")])
    with TemporaryDirectory(dir=".local") as temp:
        reference = Path(temp) / "MainActivity.java"
        code = SOURCE.read_text()
        option = "line.setLineBreakWordStyle(android.graphics.text.LineBreakConfig.LINE_BREAK_WORD_STYLE_PHRASE);"
        check(code.count(option) == 1, "Unexpected example source")
        reference.write_text(code.replace(option, ""))
        run(reference, folder / "default", *SMALL, actions, resources=resources)
    run(SOURCE, folder / "phrase", *SMALL, actions, resources=resources)
    for mode in ("default", "phrase"):
        root = folder / mode
        cuts, wrapped = [], []
        for i, words in enumerate(sayings):
            label = expect(root, f"say{i}", 0, 0, words, edit=False)
            expect(root, f"edit{i}", 0, 0, words, edit=True)
            rows = line_parts(label)
            check(label["locale"] == "ko-KR" and rows and "".join(rows) == words, "Layout mismatch")
            if i == len(sayings)-1:
                check(rows == ["별 하나🌙\n", "\n", "지붕 위에 쉬어 가자."], "Manual break lost")
                continue
            if len(rows) > 1:
                wrapped.append(i)
            if any(not (a[-1].isspace() or b[0].isspace()) for a, b in zip(rows, rows[1:])):
                cuts.append(i)
        expect(root, "preview", 0, 0, sayings[-1], edit=False, confirming=True)
        print(mode, "wrapped", wrapped, "split inside an eojeol", cuts)
        check(len([i for i in wrapped if i < 10]) == 7, "Different font metrics")
        check(cuts[:7] == [1, 2, 3, 5, 6, 7, 9] if mode == "default" else not cuts,
              "Inspect word boundaries")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    cases = {test.__name__: test for test in (correction, keyboard, enlarged, edge, longer, wrapping)}
    parser.add_argument("--resources", type=Path)
    parser.add_argument("--case", choices=cases)
    args = parser.parse_args()
    for name, test in cases.items():
        if args.case in (None, name):
            test(args.destination / name, resources=args.resources)


if __name__ == "__main__":
    main()
