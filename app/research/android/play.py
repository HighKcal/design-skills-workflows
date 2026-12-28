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


def assign(pair, left, right, resources, size):
    pair, apk = local(pair), local(resources)
    check(ROOT / ".local" in pair.parents and ROOT / ".local" in apk.parents
          and apk.suffix == ".apk" and apk.is_file(), "전용 비교 자료와 시험 리소스 확인")
    check(len(size) == 2 and all(100 <= d <= 2048 for d in size), "창 크기 확인")
    people = (area(left), area(right))
    check(people[0] != people[1] and not any(d.exists() for dirs in people for d in dirs),
          "미사용 검토 폴더 두 개가 필요합니다.")
    group, order = secrets.token_hex(12), secrets.choice(("AB", "BA"))
    programs = {tag: local(pair / tag / "out" / CLASS).read_bytes() for tag in "AB"}
    for (shown, private), labels in zip(people, (order, order[::-1])):
        private.mkdir(mode=0o700, parents=True)
        keep(private / "theme.apk", apk.read_bytes())
        for i, tag in enumerate(labels, 1):
            (private / str(i)).mkdir()
            keep(private / str(i) / CLASS, programs[tag])
        save(private / "record.json", dict(group=group, order=labels, size=size, current=1,
                                           history=[[], []]))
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
    actions = []
    for j, e in enumerate(entries):
        if j:
            actions.append(e["action"])
        actions.append({"shot": e["name"]})
    with TemporaryDirectory(dir=private) as tmp:
        work = Path(tmp)
        save(work / "actions.json", actions)
        with local(private / "last.log").open("wb") as log:
            result = subprocess.run([
                sys.executable, "-B", "-m", "research.android.run", local(private / str(i) / CLASS),
                work / "out", "--size", *map(str, data["size"]), "--actions", work / "actions.json",
                "--resources", local(private / "theme.apk"),
            ], stdout=log, stderr=subprocess.STDOUT)
        check(result.returncode == 0, "실행 실패. 진행자가 로컬 기록을 확인해야 합니다.")
        for e in entries:
            name = e["name"] + ".png"
            size, image = screen(work / "out" / name)
            check(list(size) == data["size"], "잘못된 창 크기")
            digest = sha256(image).hexdigest()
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
    for op in ("start", "tap", "swipe", "wait", "finish"):
        sub = actions.add_parser(op)
        sub.add_argument("folder", type=Path)
        sub.add_argument("values", nargs="*", type=int)
        if op != "start":
            sub.add_argument("--why", help="Prediction or observation. Defaults to standard input.")
    args = cli.parse_args()
    try:
        if args.op == "prepare":
            assign(args.pair, args.first, args.second, args.resources, args.size)
        else:
            reason = "" if args.op == "start" else args.why or sys.stdin.read()
            print(replay(args.folder, args.op, args.values, reason))
    except (ValueError, OSError, KeyError) as error:
        raise SystemExit(str(error) if isinstance(error, ValueError) else "검토 폴더와 기록 확인") from None


if __name__ == "__main__":
    main()
