"""Replay the five-year-old picture-book workshop with specific Android layouts."""
import argparse
from dataclasses import dataclass, replace
from functools import partial
import json
from pathlib import Path

from PIL import Image
from lab import check
from research.android.run import run as run_android
from research.cases.panels import artwork, find_phrase, lines_in_view

# Keep old content-only coordinates, images and input timings for the 0005 comparisons.
run = partial(run_android, archive_content=True)

FRIENDS = ("토끼", "부엉이", "고슴도치")
GIFTS = ("줄무늬 베개", "찻잔", "꽃 한 송이")
ORIGINAL = "내 꿈을 반 나눠 줄게."
TEA = "한 모금만 마셔 봐.\n구름 맛이 날 거야."
FIRST = TEA.replace("구름", "바다")
DRAFT = "이 꽃이 피면\n네가 먼저"
FLOWERS = DRAFT + " 웃어 줘."
SMALL, WIDE = (360, 720), (760, 640)
PATH = ((0, 0), (0, 1), (0, 2), (1, 2), (1, 1), (1, 0), (2, 0), (2, 1), (2, 2))


@dataclass(frozen=True)
class Layout:
    columns: tuple
    friend: int
    gift: int
    field: tuple
    read: tuple
    edit: tuple
    back: tuple
    discard: tuple = ()


LAYOUTS = {
    "bubble": (
        Layout((65, 181, 289), 460, 591, (176, 338), (240, 680), (180, 668), (90, 680)),
        Layout((474, 586, 694), 206, 433, (195, 556), (662, 590), (378, 593), (490, 590)),
    ),
    "lines": (
        Layout((65, 181, 289), 350, 478, (96, 608), (250, 676), (180, 678), (80, 679), (256, 679)),
        Layout((440, 565, 681), 178, 350, (479, 497), (662, 590), (378, 593), (465, 590), (566, 590)),
    ),
}
LAYOUTS["book"] = (
    replace(LAYOUTS["bubble"][0], discard=(260, 680)),
    replace(LAYOUTS["bubble"][1], discard=(662, 590)),
)


def tap(point):
    return {"tap": list(point)}


def shot(name):
    return {"shot": name}


def utf16(text):
    return len(text.encode("utf-16-le")) // 2


def rewrite(layout, old, new):
    return [tap(layout.field), {"select": [0, utf16(old)]}, {"commit": new}]


def undo(layout, name):
    steps = [tap(layout.back)]
    if layout.discard:
        steps.extend([shot(name + "-question"), tap(layout.discard)])
    return steps + [shot(name)]


def workshop(layout):
    def friend(i):
        return tap((layout.columns[i], layout.friend))

    def gift(i):
        return tap((layout.columns[i], layout.gift))

    i = FIRST.index("바다")
    return [
        shot("start"), friend(1), shot("owl"), gift(1), shot("cup"),
        *rewrite(layout, ORIGINAL, FIRST), shot("before-fix"), {"select": [i, i+2]},
        {"compose": "구"}, {"commit": "구름"}, shot("corrected"), tap(layout.read),
        shot("tea"), tap(layout.edit), friend(2), gift(2), *rewrite(layout, TEA, DRAFT),
        shot("writing"), {"recreate": True}, shot("returned"), {"commit": " 웃어 줘."},
        shot("continued"), *undo(layout, "discarded"),
        tap(layout.edit), friend(2), gift(2), *rewrite(layout, TEA, FLOWERS),
        tap(layout.read), shot("flowers"), {"resize": list(WIDE)}, shot("wider"),
        {"resize": list(SMALL)}, shot("smaller"), tap(layout.edit), friend(0), gift(0),
        *rewrite(layout, FLOWERS, "아직 쓰는 중"), *undo(layout, "latest"),
    ]


def separate_wide(layout):
    return [
        shot("start"), tap((layout.columns[2], layout.friend)), tap((layout.columns[2], layout.gift)),
        *rewrite(layout, ORIGINAL, FLOWERS), shot("writing"), tap(layout.read), shot("flowers"),
        {"recreate": True}, shot("again"),
    ]


def grid(layout):
    steps = []
    for index, (a, b) in enumerate(PATH):
        if index:
            x, y = PATH[index-1]
            check((a != x) ^ (b != y), "Change just one choice")
            steps.append(tap(layout.edit))
            if x != a:
                steps.append(tap((layout.columns[a], layout.friend)))
            else:
                steps.append(tap((layout.columns[b], layout.gift)))
        steps.extend([shot(f"edit{a}{b}"), tap(layout.read), shot(f"read{a}{b}")])
    return steps


def scene(folder, stem):
    return json.loads((folder / (stem + ".json")).read_text())


def page_mode(data):
    """Distinguish audience, discard preview and editor in these layouts."""
    nodes = data["views"]
    actions = {n.get("label") or n.get("text") for n in nodes
               if "selection" not in n and n.get("enabled") and n.get("clickable")
               and n.get("intersects")}
    fields = sum("selection" in n for n in nodes)
    edit = "함께 보기" in actions
    read = bool({"다른 장면 만들기", "장면 고치기"} & actions)
    resumes = {"계속 쓰기", "계속 고치기"} & actions
    discard = {"버리고 돌아가기", "수정만 버리기"} & actions
    asking = bool(resumes or discard)
    if sum((edit, read, asking)) != 1:
        return None
    if edit and fields == 1:
        return "edit"
    if not fields:
        if read:
            return "read"
        if len(discard) == len(resumes) == 1:
            return "confirm"
    return None


def below_picture(matches, picture):
    """The Moonbook confirmation can show the same words on both pages."""
    x, y, w, h = picture["rect"]
    return [label for label in matches if label["rect"][:3] == [x, y + h, w]]


def expect(folder, name, a, b, words, *, edit, size=SMALL, confirming=False):
    data = scene(folder, name)
    context = f"{folder.name} • {name}"
    check((data["width"], data["height"]) == size, f"Size • {context}")
    nodes = data["views"]
    descriptions = [n for n in nodes if FRIENDS[a] in n.get("label", "")
                    and GIFTS[b] in n["label"] and "달에게" in n["label"] and n["intersects"]]
    check(len(descriptions) == 1, f"Scene description • {context}")
    mode = "edit" if edit else "confirm" if confirming else "read"
    check(page_mode(data) == mode, f"Expected {mode} • {context}")
    if edit:
        selected = {n.get("label") for n in nodes if n["selected"] and n["clickable"]}
        check(selected == {FRIENDS[a], GIFTS[b]}, f"Selection • {context}")
    labels = find_phrase(data, words, editing=edit)
    if confirming and any(n.get("label") == "수정만 버리기" for n in nodes):
        labels = below_picture(labels, descriptions[0])
    check(len(labels) == 1, f"Expected caption • {context}")
    check(lines_in_view(labels[0]) is True, f"Inspect line visibility • {context}")
    return labels[0]


def same(folder, *names):
    check(len({(folder / f"{name}.png").read_bytes() for name in names}) == 1,
          "Different rendered pages • " + ", ".join(names))


def inspect(dest, style):
    work = dest / "workshop"
    for name, a, b, line in [
        ("start", 0, 0, ORIGINAL), ("owl", 1, 0, ORIGINAL), ("cup", 1, 1, ORIGINAL),
        ("before-fix", 1, 1, FIRST), ("corrected", 1, 1, TEA), ("writing", 2, 2, DRAFT),
        ("returned", 2, 2, DRAFT), ("continued", 2, 2, FLOWERS),
    ]:
        field = expect(work, name, a, b, line, edit=True)
        if name == "returned":
            check(scene(work, name)["generation"] == 1, "Recreation missing")
            check(field["focus"] and field["selection"] == [len(DRAFT)] * 2, "Cursor not restored")
    for name in ("tea", "discarded"):
        expect(work, name, 1, 1, TEA, edit=False)
    for name in ("flowers", "wider", "smaller", "latest"):
        expect(work, name, 2, 2, FLOWERS, edit=False, size=WIDE if name == "wider" else SMALL)
    if LAYOUTS[style][0].discard:
        expect(work, "discarded-question", 1, 1, TEA, edit=False, confirming=True)
        expect(work, "latest-question", 2, 2, FLOWERS, edit=False, confirming=True)
    same(work, "tea", "discarded")
    same(work, "flowers", "smaller", "latest")
    wide = dest / "wide"
    expect(wide, "start", 0, 0, ORIGINAL, edit=True, size=WIDE)
    expect(wide, "writing", 2, 2, FLOWERS, edit=True, size=WIDE)
    for name in ("flowers", "again"):
        expect(wide, name, 2, 2, FLOWERS, edit=False, size=WIDE)
    same(wide, "flowers", "again")
    check((wide / "flowers.png").read_bytes() == (work / "wider.png").read_bytes(),
          "Compare direct and resized views")
    for folder, size, region in [(dest / "grid", SMALL, (0, 165, 360, 426)),
                                 (dest / "grid-wide", WIDE, (110, 136, 650, 410))]:
        frames = {}
        for a, b in PATH:
            expect(folder, f"edit{a}{b}", a, b, ORIGINAL, edit=True, size=size)
            expect(folder, f"read{a}{b}", a, b, ORIGINAL, edit=False, size=size)
            with Image.open(folder / f"read{a}{b}.png") as image:
                frames[a, b] = image.copy()
        duplicates = artwork(frames, region, first=range(3), second=range(3))
        check(not duplicates, f"Repeated illustration crop • {folder.name} • {duplicates}")
    print("Android • two return targets, corrected text, 2 × 9 distinct picture regions")
    print("Check depicted subjects, occlusion and legibility visually.")


def execute(source, dest, style, *, resources=None):
    phone, wide = LAYOUTS[style]
    for name, size, actions in [("workshop", SMALL, workshop(phone)),
                                ("wide", WIDE, separate_wide(wide)),
                                ("grid", SMALL, grid(phone)),
                                ("grid-wide", WIDE, grid(wide))]:
        run(source, dest / name, *size, actions, resources=resources)
    inspect(dest, style)


def diagnose(source, dest, style, *, resources=None):
    """Additional probes outside the original decision. Keep the observed direction."""
    phone, _ = LAYOUTS[style]
    start = "밤이 오면\n너에게 "
    end = "말할게."
    changed = "너와 함께 할게."
    actions = [*rewrite(phone, ORIGINAL, start), {"compose": "마"}, shot("letter"),
               {"recreate": True}, shot("back"), {"commit": end}, shot("say"),
               {"select": [11, 7]}, shot("reverse"), {"recreate": True}, shot("reloaded"),
               {"resize": list(WIDE)}, shot("wide"), {"commit": "와 함께 "}, shot("changed"),
               {"resize": list(SMALL)}, shot("phone"), {"fontScale": 1.7}, shot("large"),
               {"swipe": [170, 564, 170, 100]}, shot("bottom")]
    run(source, dest, *SMALL, actions, resources=resources)
    for name in ["letter", "back", "say", "reverse", "reloaded", "wide", "changed",
                 "phone", "large", "bottom"]:
        if name in ("letter", "back"):
            phrase = start + "마"
        elif name in ("say", "reverse", "reloaded", "wide"):
            phrase = start + end
        else:
            phrase = "밤이 오면\n" + changed
        field, = find_phrase(scene(dest, name), phrase, editing=True)
        print(name, field["selection"], "focus", field["focus"], "lines", lines_in_view(field))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("destination", type=Path)
    cli.add_argument("style", choices=LAYOUTS)
    cli.add_argument("--resources", type=Path)
    cli.add_argument("--diagnose", action="store_true")
    args = cli.parse_args()
    action = diagnose if args.diagnose else execute
    action(args.source, args.destination, args.style, resources=args.resources)
