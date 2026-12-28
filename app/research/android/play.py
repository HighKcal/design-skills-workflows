"""Choose a gesture from a screenshot without seeing a source file or the other app.

Run one trusted, deterministic and self-contained Activity. Each new gesture
replays this reader's prefix on a fresh host and checks every prior screenshot.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import secrets
import subprocess
import sys
from tempfile import TemporaryDirectory

from lab import ROOT, check, save
from research.android.run import local
from research.firstlook import keep, screen
from research.glance import directory

QUEUE = ROOT / ".local" / "android-queue"
CLASS = "MainActivity.java"


def area(folder):
    shown = directory(folder)
    check(shown != QUEUE and QUEUE.resolve() == QUEUE, "전용 작업 폴더 확인")
    return shown, local(QUEUE / shown.name)


def launch(work, source, apk, size, actions, log, *, public_api):
    save(work / "actions.json", actions)
    with local(log).open("wb") as stream:
        result = subprocess.run([
            sys.executable, "-B", "-m", "research.android.run", local(source),
            work / "out", "--size", *map(str, size), "--actions", work / "actions.json",
            "--resources", local(apk), *(["--public-api"] if public_api else []),
        ], stdout=stream, stderr=subprocess.STDOUT)
    check(result.returncode == 0, "출발 경로를 다시 실행할 수 없습니다." if log.parent == work else
          "실행 실패. 진행자가 로컬 기록을 확인해야 합니다.")


def opening(pair, program, resources, size, *, public_api):
    """Verify a mid-task start against two separately reviewed images, before assignment."""
    folder = local(pair / "opening")
    steps = json.loads(local(folder / "steps.json").read_text())
    check(isinstance(steps, dict) and set(steps) == {"prefix", "check"}, "출발과 확인 경로를 지정하세요.")
    for part in steps.values():
        check(isinstance(part, list) and part, "출발과 확인에 각각 한 단계 이상 필요합니다.")
        for step in part:
            check(isinstance(step, dict) and len(step) == 1 and next(iter(step)) in
                  {"tap", "swipe", "wait", "key", "select", "commit", "compose", "recreate", "fontScale"},
                  "고정된 창에서 캡처 없이 동작만 지정하세요.")
    actions = [*steps["prefix"], {"shot": "start"}, *steps["check"], {"shot": "check"}]
    expected = {}
    for name in ("start", "check"):
        bounds, png = screen(folder / f"{name}.png")
        check(list(bounds) == list(size), "출발 자료의 창 크기 확인")
        expected[name] = sha256(png).hexdigest()
    with TemporaryDirectory(dir=ROOT / ".local") as temp:
        work = Path(temp)
        keep(work / CLASS, program)
        keep(work / "theme.apk", resources)
        launch(work, work / CLASS, work / "theme.apk", size, actions,
               work / "preflight.log", public_api=public_api)
        for name, digest in expected.items():
            _, png = screen(work / "out" / f"{name}.png")
            check(sha256(png).hexdigest() == digest, f"{name} 장면이 검토한 파일과 다릅니다.")
    return dict(steps=steps, expected=expected)


def assign(pair, left, right, resources, size, *, mid_task=False, public_api=False):
    pair, apk = local(pair), local(resources)
    check(ROOT / ".local" in pair.parents and ROOT / ".local" in apk.parents
          and apk.suffix == ".apk" and apk.is_file(), "전용 비교 자료와 시험 리소스 확인")
    check(len(size) == 2 and all(100 <= d <= 2048 for d in size), "창 크기 확인")
    people = (area(left), area(right))
    check(people[0] != people[1] and not any(d.exists() for dirs in people for d in dirs),
          "미사용 검토 폴더 두 개가 필요합니다.")
    group, order = secrets.token_hex(12), secrets.choice(("AB", "BA"))
    programs = {tag: local(pair / tag / "out" / CLASS).read_bytes() for tag in "AB"}
    theme = apk.read_bytes()
    openings = {}
    if mid_task:
        for tag, program in programs.items():
            openings[tag] = opening(pair / tag, program, theme, size, public_api=public_api)
    for (shown, private), labels in zip(people, (order, order[::-1])):
        private.mkdir(mode=0o700, parents=True)
        keep(private / "theme.apk", theme)
        for i, tag in enumerate(labels, 1):
            (private / str(i)).mkdir()
            keep(private / str(i) / CLASS, programs[tag])
        save(private / "record.json", dict(group=group, order=labels, size=size, current=1,
                                           history=[[], []], public_api=public_api,
                                           openings=[openings.get(tag) for tag in labels]))
        shown.mkdir(mode=0o700)


def replay(folder, operation, values=(), reason=""):
    shown, private = area(folder)
    record = local(private / "record.json")
    data = json.loads(record.read_text())
    i = data["current"]
    check(i in (1, 2), "검토가 끝났습니다.")
    entries = data["history"][i-1]
    total = len(entries)
    if operation == "finish":
        check(not values and entries and reason.strip(), "한 안을 사용하고 관찰 내용을 기록하세요.")
        keep(shown / f"{i}.md", (reason.strip() + "\n").encode())
        data["current"] += 1
        save(record, data)
        return "다음 안을 처음부터 시작하세요." if i == 1 else "두 관찰이 끝났습니다. 이제 비교하세요."
    check((operation == "start") == (not entries), "처음에만 start로 시작하세요.")
    check(operation in ("start", "tap", "swipe", "wait") and
          len(values) == {"start": 0, "tap": 2, "swipe": 4, "wait": 1}[operation],
          "start 또는 tap x y, swipe x y x2 y2, wait ms")
    check(operation == "start" or reason.strip(), "먼저 예상한 변화를 적으세요.")
    if operation == "wait":
        check(0 <= values[0] <= 60000, "대기 시간 확인")
    else:
        check(all(0 <= x < data["size"][j % 2] for j, x in enumerate(values)), "창 좌표 확인")
    command = {operation: values[0] if operation == "wait" else list(values)}
    entry = dict(why=reason.strip(), action=command, name=f"{i}-{total:02}")
    entries.append(entry)
    start = data.get("openings", [None, None])[i-1]
    actions = list(start["steps"]["prefix"]) if start else []
    for j, e in enumerate(entries):
        if j:
            actions.append(e["action"])
        actions.append({"shot": e["name"]})
    with TemporaryDirectory(dir=private) as tmp:
        work = Path(tmp)
        launch(work, private / str(i) / CLASS, private / "theme.apk", data["size"], actions,
               private / "last.log", public_api=data.get("public_api", False))
        for e in entries:
            name = e["name"] + ".png"
            size, image = screen(work / "out" / name)
            check(list(size) == data["size"], "잘못된 창 크기")
            digest = sha256(image).hexdigest()
            if start and e is entries[0]:
                check(digest == start["expected"]["start"], "준비한 출발 장면과 차이가 있습니다.")
            if e is not entry:
                check(e["digest"] == digest and local(shown / name).read_bytes() == image,
                      "동일 경로 재현에 차이가 있습니다. 진행자가 확인해야 합니다.")
        keep(shown / name, image)
    entry["digest"] = digest
    save(record, data)
    return name


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    actions = cli.add_subparsers(dest="op", required=True)
    prepare = actions.add_parser("prepare")
    for attr in ("pair", "first", "second", "resources"):
        prepare.add_argument(attr, type=Path)
    prepare.add_argument("--size", type=int, nargs=2, required=True)
    prepare.add_argument("--mid-task", action="store_true",
                         help="Replay each design's reviewed opening/steps.json before the first view")
    prepare.add_argument("--public-api", action="store_true",
                         help="Compile the Activity against the public API 35 stubs")
    for op in ("start", "tap", "swipe", "wait", "finish"):
        sub = actions.add_parser(op)
        sub.add_argument("folder", type=Path)
        sub.add_argument("values", nargs="*", type=int)
        if op != "start":
            sub.add_argument("--why", help="Prediction or observation. Defaults to standard input.")
    args = cli.parse_args()
    try:
        if args.op == "prepare":
            assign(args.pair, args.first, args.second, args.resources, args.size,
                   mid_task=args.mid_task, public_api=args.public_api)
        else:
            reason = "" if args.op == "start" else args.why or sys.stdin.read()
            print(replay(args.folder, args.op, args.values, reason))
    except (ValueError, OSError, KeyError) as error:
        raise SystemExit(str(error) if isinstance(error, ValueError) else "검토 폴더와 기록 확인") from None


if __name__ == "__main__":
    main()
