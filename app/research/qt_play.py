"""Present two anonymous Qt Quick apps in opposite orders on a local socket."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
import time

from lab import ROOT, check
from research.firstlook import CHOICES, keep, stamp
from research.glance import directory
from research.qt_input import IME_ACTIONS
from research.qt_record import (MAX_ACTIONS, assign, command, compare, encoded, inspect,
                                first_frame, panes, prefer, private, read)


def address(folder):
    return str((private(folder) / "ctl").relative_to(ROOT))


def receive(sock):
    data = bytearray()
    while block := sock.recv(8192):
        data.extend(block)
        check(len(data) <= 32768, "메시지가 깁니다.")
    return json.loads(data)


def request(folder, action, why=""):
    with socket.socket(socket.AF_UNIX) as client:
        # A prepared launch may replay up to 60 steps of up to 5 s each.
        client.settimeout(30 + 5 * MAX_ACTIONS if action == "start" else 30)
        client.connect(address(folder))
        client.sendall(encoded(dict(action=action, why=why)))
        client.shutdown(socket.SHUT_WR)
        reply = receive(client)
        check(reply["ok"], reply["message"])
        return reply["message"]


def wait_for_client(listener):
    """Keep QML timers and input alive while the reviewer examines the PNGs."""
    from PySide6.QtCore import QEventLoop, QSocketNotifier, QTimer
    loop = QEventLoop()
    source = QSocketNotifier(listener.fileno(), QSocketNotifier.Read, loop)
    source.activated.connect(loop.quit)
    timer = QTimer(loop)
    timer.setSingleShot(True)
    timer.timeout.connect(loop.quit)
    timer.start(20 * 60 * 1000)
    loop.exec()
    source.setEnabled(False)
    check(timer.isActive(), "20분 동안 입력이 없었습니다.")
    return listener.accept()[0]


def png(image):
    from PySide6.QtCore import QBuffer, QIODevice
    buffer = QBuffer()
    check(buffer.open(QIODevice.WriteOnly) and image.save(buffer, "PNG"), "PNG 변환 확인")
    return bytes(buffer.data())


def review(folder, listener, variant):
    """Run every variant in a new process with its assigned windows."""
    from PySide6.QtCore import qVersion
    from research.quick import application
    from research.qt_pair import session, dimensions

    check(os.environ.get("QT_QPA_PLATFORM") == "offscreen", "전용 환경 필요")
    app = application()
    app.setQuitOnLastWindowClosed(False)
    hidden = private(folder)
    assignment = read(hidden / "assignment.json")
    meta = json.loads(assignment)
    names = panes(meta["output"])
    start = first_frame(meta, meta["order"][variant-1])
    source = hidden / str(variant) / "Main.qml"
    check(stamp(read(source)) == meta["digests"][variant-1] and qVersion() == meta["qt"],
          "실행 전 조건 확인")
    seq = attempts = 0
    pair = last = None

    def record(kind, **values):
        log.write(encoded(dict(type=kind, at=time.monotonic_ns(), **values)) + b"\n")
        log.flush()

    def sample(stage):
        nonlocal seq, last
        check(all(dimensions(getattr(pair, pane)) == meta[pane] for pane in names), "창 크기 확인")
        state, images, frames = pair.sample()
        if seq == 0 and start is not None:
            check(state["editor"] == start[1], "준비한 장면과 실행된 첫 장면이 다릅니다.")
        for digest, frame in frames.items():
            target = hidden / f"frame-{digest}.png"
            if not target.exists():
                keep(target, png(frame))
        if stage == "after" or any(last[p]["pixels"] != state[p] for p in names):
            last = {}
            for name, image in zip(names, images, strict=True):
                filename = f"{variant}-{seq:02}-{name}.png"
                data = png(image)
                keep(folder / filename, data)
                last[name] = dict(name=filename, png=stamp(data), pixels=state[name])
            lines.append(("직전 변화 " if stage == "before" else "관찰 ") +
                         " ".join(last[p]["name"] for p in names))
            seq += 1
        record(stage, shown=last, frames=state["frames"], focus=state["focus"])

    with ExitStack() as stack:
        log = stack.enter_context((hidden / f"{variant}.jsonl").open("xb"))
        record("begin", assignment=stamp(assignment), variant=variant, qt=qVersion())
        while True:
            with wait_for_client(listener) as client:
                client.settimeout(5)
                try:
                    msg = receive(client)
                    action, why = msg["action"], msg["why"]
                    op = command(action, why, pair is not None, meta["editor"])
                    if op == "start" and variant == 2:
                        inspect(folder, first_only=True)
                    check(attempts < MAX_ACTIONS or op == "finish", "이제 finish로 관찰을 마치세요.")
                except (ValueError, TypeError, KeyError) as e:
                    client.sendall(encoded(dict(ok=False, message=str(e))))
                    continue
                if last:
                    for item in last.values():
                        check(stamp(read(folder / item["name"])) == item["png"], "공개 화면 확인")
                lines = []
                record("intent", previous=last, action=action, why=why)
                if pair is not None:
                    sample("before")
                if op == "finish":
                    note = (why + "\n").encode()
                    keep(folder / f"{variant}.md", note)
                    record("finish", digest=stamp(note))
                    keep(hidden / f"{variant}.sha256", stamp(read(hidden / f"{variant}.jsonl")).encode())
                    lines.append("다음 안을 start로 여세요." if variant == 1 else "두 안의 관찰을 마쳤습니다.")
                else:
                    if op == "start":
                        lines.append(meta["goal"])
                        pair = stack.enter_context(session(source, meta["editor"], single=len(names) == 1))
                        if start is not None:
                            for step in start[0]:
                                pair.act(step, meta["delay"])
                    else:
                        attempts += 1
                        sent = op not in IME_ACTIONS or pair.accepts_text()
                        if sent:
                            pair.act(action, meta["delay"])
                        else:
                            lines.append("입력기 이벤트를 전달할 곳이 없습니다.")
                        record("input", delivered=None if op == "wait" else sent)
                    sample("after")
                client.sendall(encoded(dict(ok=True, message="\n".join(lines))))
                if op == "finish":
                    return


def worker(folder, listener):
    # Do not carry pointer position, keyboard focus, palette or a QML engine into the next app.
    hidden = private(folder)
    fd = listener.fileno()
    for variant in (1, 2):
        with TemporaryDirectory(dir=hidden) as work, (hidden / f"{variant}.log").open("xb") as log:
            env = os.environ.copy()
            env["HOME"] = work
            for key in ("XDG_DATA_HOME", "XDG_CONFIG_HOME", "XDG_RUNTIME_DIR", "XDG_CACHE_HOME", "TMPDIR"):
                path = Path(work) / key
                path.mkdir(mode=0o700)
                env[key] = str(path)
            args = [sys.executable, "-B", "-m", "research.qt_play", "_review", str(folder),
                    str(fd), str(variant)]
            subprocess.run(args, cwd=ROOT, env=env, pass_fds=(fd,), check=True,
                           stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT)


def prepare(pair, left, right, editor, output, delay, goal, *, revisit=None, entry=None):
    from PySide6.QtCore import qVersion
    check(os.environ.get("QT_QPA_PLATFORM") == "offscreen", "전용 환경 필요")
    assign(pair, left, right, editor, output, delay, qVersion(), goal, revisit=revisit, entry=entry)
    with ExitStack() as stack:
        listeners = []
        for folder in (left, right):
            server = stack.enter_context(socket.socket(socket.AF_UNIX))
            server.bind(address(folder))
            stack.callback(os.unlink, address(folder))
            server.listen(2)
            listeners.append(server)
        with ThreadPoolExecutor(max_workers=2) as team:
            hosts = [team.submit(worker, folder, server)
                     for folder, server in zip((left, right), listeners)]
            print("준비 완료", flush=True)
            for host in hosts:
                host.result()
    print("두 검토 종료")


def parse_action(op, args):
    if op in ("start", "finish"):
        check(not args, "인자 수 확인")
        return op
    check(len(args) == (2 if op in ("move", "click", "compose") else 1), "인자 수 확인")
    if op == "compose":
        return {op: {"commit": args[0], "preedit": args[1]}}
    if op in ("move", "click"):
        return {op: [int(v) for v in args]}
    return {op: int(args[0]) if op == "wait" else args[0]}


def main():
    check(Path.cwd() == ROOT, "app/에서 실행하세요.")
    if sys.argv[1:2] == ["_review"]:
        with socket.socket(fileno=int(sys.argv[3])) as sock:
            return review(directory(Path(sys.argv[2])), sock, int(sys.argv[4]))
    cli = argparse.ArgumentParser(description=__doc__)
    cmd = cli.add_subparsers(dest="op", required=True)
    p = cmd.add_parser("prepare")
    c = cmd.add_parser("compare")
    for parser in (p, c):
        for name in ("pair", "left", "right"):
            parser.add_argument(name, type=Path)
    p.add_argument("--size", nargs=2, type=int, default=[1120, 720])
    target = p.add_mutually_exclusive_group()
    target.add_argument("--output", nargs=2, type=int, default=[960, 540])
    target.add_argument("--single", action="store_true")
    p.add_argument("--entry", type=Path, help="단일 창의 첫 장면과 앱별 준비 경로 JSON")
    p.add_argument("--delay", type=int, default=240)
    p.add_argument("--goal", required=True)
    p.add_argument("--revisit", choices=("same", "reverse"))
    for op in ("start", "click", "move", "key", *IME_ACTIONS, "wait", "finish", "prefer"):
        parser = cmd.add_parser(op)
        parser.add_argument("folder", type=Path)
        if op == "prefer":
            parser.add_argument("choice", choices=CHOICES)
        else:
            parser.add_argument("args", nargs="*")
        parser.add_argument("--why", default="", required=op != "start")
    args = cli.parse_args()
    try:
        if args.op == "prepare":
            entry = None
            if args.entry is not None:
                path = args.entry.absolute()
                check(args.single and (ROOT / ".local") in path.parents and path.suffix == ".json",
                      "단일 창과 .local/ 아래의 준비 기록을 사용하세요.")
                entry = json.loads(read(path))
                check(type(entry) is dict, "출발 장면과 경로가 필요합니다.")
            prepare(args.pair, args.left, args.right, args.size, None if args.single else args.output,
                    args.delay, args.goal, revisit=args.revisit, entry=entry)
        elif args.op == "compare":
            print(json.dumps(compare(args.pair, args.left, args.right), ensure_ascii=False))
        elif args.op == "prefer":
            prefer(args.folder, args.choice, args.why)
            print("선택 기록 완료")
        else:
            print(request(args.folder, parse_action(args.op, args.args), args.why))
    except (ValueError, OSError, KeyError, TypeError, subprocess.SubprocessError) as error:
        if args.op in ("prepare", "compare"):
            raise
        if type(error) is ValueError:
            sys.exit(str(error))
        sys.exit("검토 파일과 진행 상태를 확인하세요.")


if __name__ == "__main__":
    main()
