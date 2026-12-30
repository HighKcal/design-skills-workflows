"""Bind the visible Qt windows, intentions and records to each anonymous app."""
from collections import Counter
import hashlib
import json
import re
import secrets
import sys

from PIL import Image

from lab import check
from research.firstlook import CHOICES, LOCAL, keep, screen, stamp
from research.glance import directory
from research.qt_input import IME_ACTIONS, size, validate

QUEUE = LOCAL / ".qt-play"
PANES = ("editor", "output")
MAX_ACTIONS = 60


def encoded(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False).encode()


def read(path):
    check(path.is_file() and path == path.resolve(), "검토 파일 경로 확인")
    return path.read_bytes()


def private(folder):
    name = directory(folder).name
    target = QUEUE / name
    check(re.fullmatch("[-_a-z0-9]{1,32}", name) and target.resolve() == target, "검토 폴더 이름 확인")
    return target


def sources(pair):
    pair = directory(pair)
    apps = {}
    for side in "AB":
        out = pair / side / "out"
        check(out.resolve() == out and [p.name for p in out.iterdir()] == ["Main.qml"],
              "직접 검토한 단일 Main.qml 필요")
        apps[side] = read(out / "Main.qml")
        check(apps[side].strip(), "작품 본문 확인")
    return apps


def panes(output):
    if output is None:
        return ("editor",)
    size(output)
    return PANES


def first_frame(meta, order):
    """A prepared entry is a real input route, separate from what the reviewer does."""
    entry = meta.get("entry")
    if entry is None:
        return None
    check(meta["output"] is None and isinstance(entry, dict) and set(entry) == {"scene", "routes", "pixels"},
          "단일 창의 출발 장면이 필요합니다.")
    check(type(entry["routes"]) is dict and type(entry["pixels"]) is dict and
          re.fullmatch(r"[-_A-Za-z0-9]+\.png", entry["scene"]) and
          set(entry["routes"]) == set(entry["pixels"]) == {"A", "B"}, "출발 장면과 양쪽 경로 확인")
    route = entry["routes"][order]
    check(type(route) is list and 0 <= len(route) <= MAX_ACTIONS, "준비 입력 수 확인")
    for step in route:
        validate(step, meta["editor"])
        check("resize" not in step, "배정한 크기를 유지하세요.")
    digest = entry["pixels"][order]
    check(re.fullmatch("[0-9a-f]{64}", digest), "출발 장면 지문 확인")
    return route, digest


def entry_plan(pair, spec, editor, output):
    check(type(spec) is dict and set(spec) == {"scene", "routes"}, "출발 장면과 조작 경로 확인")
    scene = spec["scene"]
    check(type(scene) is str and re.fullmatch(r"[-_A-Za-z0-9]+\.png", scene), "출발 장면 이름 확인")
    pixels = {tag: picture(directory(pair) / tag / "views" / scene, editor)["pixels"] for tag in "AB"}
    result = dict(spec, pixels=pixels)
    for tag in "AB":
        first_frame(dict(output=output, editor=editor, entry=result), tag)
    return result


def finished(folder, variant):
    """Check the note against the application log saved when finish returned."""
    hidden = private(folder)
    raw = read(hidden / f"{variant}.jsonl")
    check(read(hidden / f"{variant}.sha256") == stamp(raw).encode(), "마감 뒤 조작 기록 변경")
    end = json.loads(raw.splitlines()[-1])
    check(end["type"] == "finish" and end["digest"] == stamp(read(folder / f"{variant}.md")),
          "마감 뒤 관찰 기록 변경")
    return raw


def assign(pair, left, right, editor, output, delay, qt, goal, *, revisit=None, entry=None):
    check(revisit in (None, "same", "reverse"), "재제시 조건 확인")
    check(type(goal) is str and 0 < len(goal.strip()) <= 4096, "같은 과제 문구 필요")
    size(editor)
    panes(output)
    if entry is not None:
        entry = entry_plan(pair, entry, editor, output)
    check(type(delay) is int and 1 <= delay <= 5000, "입력 뒤 대기 시간 확인")
    apps = sources(pair)
    participants = [directory(left), directory(right)]
    check(participants[0] != participants[1] and all(not p.exists() and not private(p).exists()
          for p in participants), "서로 다른 새 경로 두 곳 필요")
    group = secrets.token_hex(16)
    order = secrets.choice(("AB", "BA"))
    for folder, tags in zip(participants, (order, order[::-1])):
        target = private(folder)
        target.mkdir(mode=0o700, parents=True)
        folder.mkdir()
        info = dict(group=group, order=tags, editor=editor, output=output, delay=delay, qt=qt, goal=goal.strip(),
                    digests=[stamp(apps[k]) for k in tags], sealed=True)
        if entry is not None:
            info["entry"] = entry
        if revisit:
            info["revisit"] = revisit
            info["revisitInFolder"] = True
        keep(target / "assignment.json", encoded(info))
        for variant, tag in enumerate(tags, 1):
            place = target / str(variant)
            place.mkdir()
            keep(place / "Main.qml", apps[tag])


def command(action, why, started, viewport):
    check(type(why) is str and len(why) <= 4096, "예상과 관찰 길이 확인")
    if not started:
        check(action == "start" and not why, "처음에는 start를 사용하세요.")
        return "start"
    check(why.strip(), "입력 전 예상 또는 최종 관찰을 남기세요.")
    if action == "finish":
        return "finish"
    op, _ = validate(action, viewport)
    check(op != "resize", "배정한 크기를 유지하세요.")
    return op


def picture(path, dims):
    got, raw = screen(path)
    check(list(got) == dims and sys.byteorder == "little", "화면 크기 또는 바이트 순서 확인")
    with Image.open(path) as img:
        rgba = img.convert("RGBA")
        check(rgba.getextrema()[3] == (255, 255), "불투명한 화면 필요")
        value = hashlib.sha256(f"{img.width}x{img.height} RGB32\n".encode("ascii"))
        value.update(rgba.tobytes("raw", "BGRA"))
    return {"png": stamp(raw), "pixels": value.hexdigest()}


def inspect(folder, *, first_only=False):
    folder = directory(folder)
    hidden = private(folder)
    assignment = read(hidden / "assignment.json")
    info = json.loads(assignment)
    check(info["order"] in ("AB", "BA") and len(info["digests"]) == 2, "배정 확인")
    check(type(info.get("goal")) is str and info["goal"].strip(), "검토 과제 확인")
    size(info["editor"])
    names = panes(info["output"])
    check(info.get("sealed", True) is True and
          ("sealed" in info or (info["output"] is not None and "entry" not in info)), "마감 방식 확인")
    check(type(info["delay"]) is int and 1 <= info["delay"] <= 5000, "대기 시간 확인")
    files, known = set(), set()
    receipts, results = [stamp(assignment)], []
    at = 0
    for variant in ((1,) if first_only else (1, 2)):
        app = read(hidden / str(variant) / "Main.qml")
        check(stamp(app) == info["digests"][variant-1], "검토한 앱 확인")
        start = first_frame(info, info["order"][variant-1])
        raw = finished(folder, variant) if info.get("sealed") else read(hidden / f"{variant}.jsonl")
        receipts.append(stamp(raw))
        rows = iter(json.loads(line) for line in raw.splitlines())
        count = Counter()
        seq, last = 0, None
        route, shown, distinct, shifted = [], [], [], []

        def take(kind):
            nonlocal at
            row = next(rows, None)
            check(row and row["type"] == kind and type(row["at"]) is int and at <= row["at"],
                  "검토 순서 확인")
            at = row["at"]
            return row

        def view(stage):
            nonlocal seq, last
            row = take(stage)
            check(type(row["focus"]) is bool and type(row["frames"]) is list, "초점과 관찰 확인")
            if not row["focus"]:
                count["unfocused"] += 1
            check(set(row["shown"]) == set(names), "배정한 창 수 확인")
            check(info["output"] is not None or not row["frames"], "단일 창의 별도 출력 기록")
            ends = set()
            if info["output"] is not None:
                ends.add(row["shown"]["output"]["pixels"])
                if last is not None:
                    ends.add(last["output"]["pixels"])
            if seq == 0 and start is not None:
                check(row["shown"]["editor"]["pixels"] == start[1], "인계한 첫 장면 확인")
            for digest in row["frames"]:
                if digest and digest not in ends:
                    count["intermediate"] += 1
                count["swaps"] += 1
                if digest is None:
                    count["missed"] += 1
                elif digest not in known:
                    check(re.fullmatch("[0-9a-f]{64}", digest), "중간 장 지문 확인")
                    path = hidden / f"frame-{digest}.png"
                    check(picture(path, info["output"])["pixels"] == digest, "중간 장 내용 확인")
                    known.add(digest)
            if stage == "before" and row["shown"] == last:
                return
            if stage == "before":
                count["changedBefore"] += 1
                if op != "finish":
                    shifted.append(len(route) + 1)
                for pane in names:
                    if last[pane]["pixels"] != row["shown"][pane]["pixels"]:
                        count[pane + "ChangedBefore"] += 1
            shown.append([row["shown"][p]["pixels"] for p in names])
            if not distinct or distinct[-1] != shown[-1]:
                distinct.append(shown[-1])
            for pane in names:
                name = f"{variant}-{seq:02}-{pane}.png"
                check(row["shown"][pane] == dict(name=name, **picture(folder / name, info[pane])),
                      "관찰 장면 대조")
                files.add(name)
            seq += 1
            last = row["shown"]

        header = take("begin")
        check(header["assignment"] == receipts[0] and header["variant"] == variant and
              header["qt"] == info["qt"], "실행 조건 확인")
        while True:
            intent = take("intent")
            check(intent["previous"] == last, "예상 직전에 보던 창을 확인하세요.")
            op = command(intent["action"], intent["why"], last is not None, info["editor"])
            if last is not None:
                view("before")
            if op == "finish":
                name = f"{variant}.md"
                note = read(folder / name)
                check(note == (intent["why"] + "\n").encode() and take("finish")["digest"] == stamp(note),
                      "마감 기록 확인")
                files.add(name)
                break
            if op != "start":
                route.append(intent["action"])
                count[op] += 1
                count["attempts"] += 1
                check(count["attempts"] <= MAX_ACTIONS, "조작 횟수 확인")
                applied = take("input")["delivered"]
                if op == "wait":
                    check(applied is None, "대기 기록 확인")
                elif applied is False:
                    check(op in IME_ACTIONS, "입력 대상 확인")
                    count["noInputTarget"] += 1
                else:
                    check(applied is True, "입력 전달 기록 확인")
                    if op != "move":
                        count["controls"] += 1
            view("after")
        check(next(rows, None) is None, "마감 뒤 추가 이력")
        results.append(dict(tag=info["order"][variant-1], views=seq, route=stamp(encoded(route)),
                            visible=stamp(encoded(shown)), scenes=stamp(encoded(distinct)),
                            shifted=shifted, **count))
    public = {p.name for p in folder.iterdir()}
    if first_only:
        check(files == {p for p in public if p.startswith(("1-", "1."))}, "첫 공개 목록 확인")
    elif info.get("revisitInFolder"):
        check(info["revisit"] in ("same", "reverse"), "재제시 조건 확인")
        order = (1, 2) if info["revisit"] == "same" else (2, 1)
        for index, variant in enumerate(order, 1):
            name = f"revisit-{index:02}.png"
            if name not in public:
                break
            check(read(folder / name) == read(folder / f"{variant}-00-editor.png"), "재제시 화면 내용 확인")
            files.add(name)
        check(public == files, "재제시 공개 목록 확인")
    else:
        check(public in (files, files | {"preference.md"}), "공개 목록 확인")
    return info, results, stamp(encoded(receipts))


def prefer(folder, choice, why):
    check(choice in CHOICES and why.strip(), "근거와 선택 필요")
    info, uses, proof = inspect(folder)
    check("revisit" not in info, "재제시 후 qt_revisit로 기록하세요.")
    check(choice == "unknown" or all(u.get("controls") for u in uses),
          "양쪽에 조작을 전달하기 전에는 unknown만 가능합니다.")
    answer = f"{choice}\n{proof}\n{why.strip()}\n".encode()
    if info.get("sealed"):
        keep(private(folder) / "choice.sha256", stamp(answer).encode())
    keep(directory(folder) / "preference.md", answer)


def compare(pair, left, right):
    apps = sources(pair)
    info, reviews = [], []
    for folder in (left, right):
        meta, uses, proof = inspect(folder)
        check("revisit" not in meta, "재제시 결과는 별도로 비교하세요.")
        order = meta["order"]
        check(meta["digests"] == [stamp(apps[tag]) for tag in order], "작품 지문 확인")
        answer = read(directory(folder) / "preference.md")
        if meta.get("sealed"):
            check(stamp(answer).encode() == read(private(folder) / "choice.sha256"), "선택 또는 근거 변경")
        if "entry" in meta:
            for tag in "AB":
                path = directory(pair) / tag / "views" / meta["entry"]["scene"]
                check(picture(path, meta["editor"])["pixels"] == meta["entry"]["pixels"][tag],
                      "배정에 쓴 출발 그림 확인")
        choice, saved, why = answer.decode().split("\n", 2)
        check(proof == saved and choice in CHOICES and why.strip(), "선택 시점과 근거 확인")
        check(choice == "unknown" or all(u.get("controls") for u in uses), "직접 사용 기록 확인")
        info.append(meta)
        first, second = uses
        reviews.append(dict(reader=folder.name, uses=uses, selection=choice,
                            sameRoute=first["route"] == second["route"],
                            sameViews=first["visible"] == second["visible"],
                            sameScenes=first["scenes"] == second["scenes"],
                            choice={"first": order[0], "second": order[1]}.get(choice, choice)))
    a, b = info
    keys = ("group", "editor", "output", "delay", "qt", "goal")
    check(a["order"] == b["order"][::-1] and all(a[k] == b[k] for k in keys) and
          a.get("entry") == b.get("entry") and a.get("sealed") == b.get("sealed"),
          "두 작품을 같은 조건의 반대 순서에서 보세요.")
    common = reviews[0]["choice"]
    if common != reviews[1]["choice"] or apps["A"] == apps["B"] or any(
            r["sameScenes"] for r in reviews):
        common = "unknown"
    return dict(goal=a["goal"], qt=a["qt"], editor=a["editor"], output=a["output"], delay=a["delay"],
                scene=a.get("entry", {}).get("scene"), sealed=a.get("sealed", False),
                reviews=reviews, sharedPreference=common)
