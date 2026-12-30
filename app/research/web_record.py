"""Read the facilitator's web-play log. Check receipts before relating the two orders."""
import argparse
from collections import Counter
import io
import json
from pathlib import Path
import sys

from PIL import Image

from lab import ROOT, check
from research.firstlook import CHOICES, keep, screen, stamp
from research.glance import directory


def read(path):
    check(path.is_file() and path.resolve() == path, "일반 파일 경로 확인")
    return path.read_bytes()


def session(folder):
    shown = directory(folder)
    hidden = ROOT / ".local/.web-play" / shown.name
    log = read(hidden / "record.ndjson")
    entries = [json.loads(row) for row in log.splitlines()]
    check(entries and entries[-1]["type"] == "finish" and entries[-1]["variant"] == 2,
          "양쪽에서 각각 관찰을 마쳐야 합니다.")
    check(all(a["at"] <= b["at"] for a, b in zip(entries, entries[1:])), "시각 순서 확인")
    diagnostics = [row["messages"] for row in entries if row["type"] == "issues"]
    steps = iter(row for row in entries if row["type"] != "issues")
    first = next(steps)
    check(first["type"] == "assignment" and first["order"] in ("AB", "BA") and
          len(first["digests"]) == 2, "배정 확인")
    size = first["size"]
    summary, expected = [], set()
    for variant in (1, 2):
        def take(*types):
            row = next(steps, None)
            check(row and row["type"] in types and row["variant"] == variant, "관찰 순서 확인")
            return row

        def frame(entry, stage):
            nonlocal last, seq
            name = f"{variant}-{seq:02}.png"
            check(entry.get("stage") == stage and entry["name"] == name, "장면 순서 확인")
            dims, data = screen(shown / name)
            last = dict(name=name, digest=stamp(data))
            check(dims == (size["width"], size["height"]) and last["digest"] == entry["digest"],
                  "화면 크기 또는 내용이 바뀌었습니다.")
            # Record shown pixels separately from the file and consecutive duplicates.
            with Image.open(io.BytesIO(data)) as image:
                visible.append(stamp(image.convert("RGBA").convert("RGBa").tobytes()))
            if not distinct or distinct[-1] != visible[-1]:
                distinct.append(visible[-1])
            seq += 1
            expected.add(name)

        html = read(hidden / str(variant) / "index.html")
        check(stamp(html) == first["digests"][variant-1], "검토한 파일과 대조 자료가 다릅니다.")
        last, seq = None, 0
        count = Counter(controls=0)
        visible, distinct = [], []
        while True:
            intent = take("intent")
            op, values, why = intent["op"], intent["values"], intent["why"]
            check(intent.get("previous") == last and
                  ((op == "start" and not last and not why) or
                   (op in ("finish", "draw", "tap", "wait") and last and why.strip())),
                  "기준 장면과 사전 기록을 확인하세요.")
            if op == "finish":
                name = f"{variant}.md"
                note = read(shown / name)
                check(not values and note == (why+"\n").encode() and take("finish")["digest"] == stamp(note),
                      "마감 기록 확인")
                expected.add(name)
                break
            if op != "start":
                before = take("before", "frame")
                if before["type"] == "frame":
                    frame(before, "before")
                    count["changedBefore"] += 1
                else:
                    check(all(before[k] == v for k,v in last.items()), "입력 직전 장면 확인")
            if op in ("tap", "draw"):
                check((len(values) == 2 if op == "tap" else 4 <= len(values) <= 1024) and
                      len(values) % 2 == 0 and all(type(n) is int and
                      0 <= n < size["height" if i%2 else "width"] for i,n in enumerate(values)),
                      "입력 좌표 확인")
                held = None
                if op == "draw":
                    held = take("frame")
                    frame(held, "held")
                touch = take("touch")
                report = touch["report"]
                check([v for p in report["path"] if len(p) == 2 for v in p] == values and
                      len(report["path"])*2 == len(values) and intent["at"] <= touch["sent"] <=
                      (held or touch)["at"] <= touch["at"], "입력 이력 확인")
                check(all(type(e["trusted"]) is bool for e in report["events"]), "이벤트 출처 확인")
                events = {e["type"] for e in report["events"] if e["trusted"]}
                if not {"touchstart","touchend"} <= events:
                    count["incompleteTouch"] += 1
                else:
                    count["controls"] += 1
                if events.intersection({"touchcancel","pointercancel"}):
                    count["cancel"] += 1
                if report["start"] != report["end"] or "scroll" in events:
                    count["scroll"] += 1
                if op == "tap":
                    clicks = [e["trusted"] for e in report["events"] if e["type"] == "click"]
                    if len(clicks) > 1:
                        count["tapMultipleClicks"] += 1
                    if "click" not in events:
                        # Retain the original count of taps without a trusted click.
                        count["tapWithoutClick"] += 1
                        count["tapOnlyUntrustedClick" if clicks else "tapNoClickEvent"] += 1
                    elif False in clicks:
                        count["tapBothClickKinds"] += 1
                count[op] += 1
            elif op == "wait":
                check(len(values) == 1 and type(values[0]) is int and 0 <= values[0] <= 60000, "대기 기록 확인")
                count["wait"] += 1
            else:
                check(not values, "시작 기록 확인")
            after = take("frame")
            frame(after, "after")
            if "delta" in after:
                check(op == "draw" and len(after["delta"]) == 2, "문서 이동 기록 확인")
                if any(after["delta"]):
                    count["netScroll"] += 1
        summary.append(dict(tag=first["order"][variant-1], frames=seq,
                            visible=stamp("".join(visible).encode()),
                            scenes=stamp("".join(distinct).encode()), **count))
    check(next(steps, None) is None, "마감 뒤 추가 기록 확인")
    files = {p.name for p in shown.iterdir()}
    check(files in (expected, expected | {"preference.md"}), "관찰 자료 누락 또는 추가 확인")
    return first, summary, len(diagnostics), stamp(log)


def choice_path(folder):
    return ROOT / ".local/.web-play" / directory(folder).name / "choice.sha256"


def controlled(uses):
    return all(use["controls"] for use in uses)


def prefer(folder, selected, text):
    check(selected in CHOICES and text.strip(), "비교 근거를 남기세요.")
    info, uses, _, digest = session(folder)
    check(selected == "unknown" or controlled(uses), "두 안에서 접촉을 확인하세요.")
    answer = f"{selected}\n{digest}\n{text.strip()}\n".encode()
    if info.get("sealed"):
        keep(choice_path(folder), stamp(answer).encode())
    keep(directory(folder) / "preference.md", answer)


def selection(folder, info, uses, digest, *, optional=False):
    """A completed session can be replayed before the first preference is submitted."""
    path = directory(folder) / "preference.md"
    proof = choice_path(folder)
    if optional and not path.exists():
        check(not proof.exists(), "선택 원문 누락")
        return None
    answer = read(path)
    if info.get("sealed"):
        check(read(proof) == stamp(answer).encode(), "선택 또는 근거 변경")
    else:
        check(not proof.exists(), "옛 기록과 새 제출 지문이 섞였습니다.")
    tag, saved, reason = answer.decode().split("\n", 2)
    check(saved == digest and tag in CHOICES and reason.strip(), "선택 이후 이력 확인")
    if info.get("sealed"):
        check(tag == "unknown" or controlled(uses), "직접 사용 기록 확인")
    return tag


def compare(pair, left, right):
    pair = directory(pair)
    sources = {tag: stamp(read(pair / tag / "out/index.html")) for tag in "AB"}
    assignments, reviews = [], []
    for folder in [left, right]:
        info, uses, issues, digest = session(folder)
        assignments.append(info)
        order = info["order"]
        check([sources[tag] for tag in order] == info["digests"], "비교 자료 지문 확인")
        tag = selection(folder, info, uses, digest)
        choice = {"first": order[0], "second": order[1]}.get(tag, tag)
        first, second = uses
        reviews.append(dict(reader=folder.name, uses=uses, issueBatches=issues, selection=tag,
                            sameViews=first["visible"] == second["visible"],
                            sameScenes=first["scenes"] == second["scenes"], choice=choice))
    a, b = assignments
    check(all(a[k] == b[k] for k in ("size", "engine", "version", "group")) and
          a.get("sealed") == b.get("sealed") and a["order"] == b["order"][::-1],
          "같은 두 작품의 반대 순서를 확인하세요.")
    choice = reviews[0]["choice"]
    if choice != reviews[1]["choice"] or sources["A"] == sources["B"] or any(
            r["sameScenes"] or not controlled(r["uses"]) for r in reviews):
        choice = "unknown"
    return dict(engine=a["engine"], version=a["version"], size=a["size"],
                sealed=a.get("sealed", False), reviews=reviews, sharedPreference=choice)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cmds = cli.add_subparsers(dest="command", required=True)
    p = cmds.add_parser("prefer")
    p.add_argument("folder", type=Path)
    p.add_argument("choice", choices=CHOICES)
    c = cmds.add_parser("compare")
    for name in ("pair", "left", "right"):
        c.add_argument(name, type=Path)
    args = cli.parse_args()
    try:
        if args.command == "prefer":
            prefer(args.folder, args.choice, sys.stdin.read())
        else:
            print(json.dumps(compare(args.pair, args.left, args.right), ensure_ascii=False))
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError):
        sys.exit("두 안의 관찰, 파일 지문과 제출 순서를 진행자가 확인해야 합니다.")


if __name__ == "__main__":
    main()
