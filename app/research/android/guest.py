"""Optional, offline Android display test. Start in app/ with bash research/env.sh."""
import argparse
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import socket
import sys
import time

from lab import ROOT, check
from research.android.run import local


BASE = ROOT / ".local"
MEDIA = {
    "tablet.iso": "31a0e40a72c008d932185c7d87aa8e2cd1e636ca8c2add8cc401b518d093930b",
    "kernel": "343a0e182023f21f1f9cf4cfae2526f1cda74bf737c2feb5c5d93962701569a8",
    "initrd.img": "389807cbdc3ebc7fcc881df848e59b632ae854243415f5b5caec28b8269b45d9",
}
SIZES = {"small": (360, 640), "large": (720, 1280), "side": (640, 360)}
NAME = re.compile(r"[a-z][a-z0-9-]{0,30}")


def scoped(path):
    path = local(path)
    check(BASE in path.parents, "Use a path inside app/.local/")
    return path


def digest(path):
    with path.open("rb") as f:
        sha = hashlib.sha256()
        for data in iter(lambda: f.read(1 << 20), b""):
            sha.update(data)
    return sha.hexdigest()


def verify(folder):
    folder = scoped(folder)
    check("," not in str(folder), "Choose a media path without commas")
    for name, expected in MEDIA.items():
        item = scoped(folder / name)
        check(item.is_file() and digest(item) == expected, f"Check {name} against the tested release")
    return folder.relative_to(ROOT)


def session(label):
    check(NAME.fullmatch(label), "Use a short lowercase session name")
    return scoped(BASE / "guest" / label)


def qemu(folder, media, size, dpi, *, ps2=True):
    """Read-only live media and an isolated folder of explicitly selected APKs."""
    work = folder.relative_to(ROOT)
    w, h = SIZES[size]
    check(dpi in (160, 320), "Use the tested densities")
    settings = ("root=/dev/ram0 androidboot.live=true ROOT=/dev/sr0 console=tty0 "
                f"console=ttyS0,115200 video=Virtual-1:{w}x{h}@60 DPI={dpi}")
    machine = "q35,accel=kvm,vmport=off" + ("" if ps2 else ",i8042=off")
    return [
        "qemu-system-x86_64", "-name", "lab-" + folder.name,
        "-machine", machine, "-cpu", "host", "-m", "4608", "-smp", "3",
        "-nodefaults", "-no-user-config", "-no-reboot",
        "-sandbox", "on,obsolete=deny,elevateprivileges=deny,spawn=deny,resourcecontrol=deny",
        "-display", "none", "-monitor", "none", "-nic", "none",
        "-qmp", f"unix:{work}/qmp,server=on,wait=off", "-serial", f"file:{work}/serial.txt",
        "-device", f"virtio-vga,xres={w},yres={h}", "-device", "qemu-xhci",
        "-device", "virtio-multitouch-pci", "-device", "usb-tablet", "-device", "usb-kbd",
        "-device", "virtio-rng-pci",
        "-drive", f"file={media}/tablet.iso,if=ide,media=cdrom,format=raw,readonly=on",
        "-drive", f"file=fat:{work}/apps,if=none,id=apks,format=raw,readonly=on",
        "-device", "usb-storage,drive=apks,removable=on",
        "-kernel", str(media / "kernel"), "-initrd", str(media / "initrd.img"),
        "-append", settings, "-trace", "virtio_gpu_cmd_res_create_2d",
        "-trace", "virtio_gpu_cmd_set_scanout",
    ]


def boot(folder, args):
    check(not folder.exists(), "Choose a new session")
    inputs = [scoped(path) for path in args.apks]
    check(len(set(p.name for p in inputs)) == len(inputs) and all(
        p.is_file() and p.suffix == ".apk" and NAME.fullmatch(p.stem) for p in inputs),
        "Give each reviewed test APK a distinct lowercase name")
    media = verify(args.media)
    cmd = qemu(folder, media, args.size, args.dpi, ps2=not args.no_ps2)
    folder.mkdir(parents=True, mode=0o700)
    share = folder / "apps"
    share.mkdir()
    for path in inputs:
        shutil.copyfile(path, share / path.name)
    info = {"size": args.size, "dpi": args.dpi, "ps2": not args.no_ps2,
            "apks": {p.name: digest(p) for p in share.iterdir()}}
    (folder / "run.json").write_text(json.dumps(info, indent=2))
    with (folder / "trace.log").open("xb") as trace:
        os.dup2(trace.fileno(), 2)
    print(folder.name, info, flush=True)
    os.execvp(cmd[0], cmd)


@contextmanager
def monitor(folder):
    check(Path.cwd() == ROOT and Path.home() == BASE / "home", "Use bash research/env.sh in app/")
    info = json.loads(scoped(folder / "run.json").read_text())
    with socket.socket(socket.AF_UNIX) as sock:
        sock.settimeout(10)
        sock.connect(str(scoped(folder / "qmp").relative_to(ROOT)))
        with sock.makefile("rb") as reader:
            check("QMP" in json.loads(reader.readline()), "No QMP greeting")

            def send(name, **fields):
                request = {"execute": name, "arguments": fields}
                sock.sendall(json.dumps(request).encode() + b"\r\n")
                while True:
                    answer = json.loads(reader.readline())
                    if "event" not in answer:
                        check("return" in answer, str(answer.get("error", name)))
                        return answer["return"]

            send("qmp_capabilities")
            check(send("query-name")["name"] == "lab-" + folder.name, "Different guest")
            yield send, SIZES[info["size"]]


def capture(send, folder, name, fmt="png"):
    check(NAME.fullmatch(name) and fmt in ("png", "ppm"), "Check capture name and format")
    path = scoped(folder / (name + "." + fmt))
    check(not path.exists(), "Choose a new capture name")
    send("screendump", filename=str(path), format=fmt)
    return path


def touch(send, size, points, *, while_down=None):
    """One finger. The tap or drag stays within the chosen guest display."""
    check(len(points) in (2, 4) and all(0 <= v < size[i % 2] for i, v in enumerate(points)),
          "Expected x y and optional end_x end_y in guest pixels")

    def event(kind, axis="x", value=0):
        return {"type": "mtt", "data": {"type": kind, "slot": 0, "axis": axis,
                "value": value, "tracking-id": -1 if kind == "end" else 1}}

    def position(x, y):
        return [event(kind="data", axis=a, value=round(32767 * (v + .5) / limit))
                for a, v, limit in zip("xy", (x, y), size)]

    def contact(active):
        return {"type": "btn", "data": {"button": "touch", "down": active}}

    x, y, *end = points
    send("input-send-event", events=[contact(True), event("begin"), *position(x, y)])
    try:
        time.sleep(.06)
        if while_down is not None:
            while_down()
        if end:
            for i in range(1, 21):
                pos = position(x + (end[0] - x) * i / 20, y + (end[1] - y) * i / 20)
                send("input-send-event", events=[event("update"), *pos])
                time.sleep(.018)
            time.sleep(.085)
    finally:
        send("input-send-event", events=[event("end"), contact(False)])


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("label")
    subs = cli.add_subparsers(dest="op", required=True)
    start = subs.add_parser("boot")
    start.add_argument("media", type=Path)
    start.add_argument("apks", type=Path, nargs="+")
    start.add_argument("--size", choices=SIZES, default="small")
    start.add_argument("--dpi", type=int, choices=(160, 320), default=160)
    start.add_argument("--no-ps2", action="store_true",
                       help="Disable the PS/2 controller for IME tests. Keep USB input.")
    screen = subs.add_parser("shot")
    screen.add_argument("name")
    screen.add_argument("--format", choices=("png", "ppm"), default="png")
    subs.add_parser("touch").add_argument("points", type=int, nargs="+")
    subs.add_parser("key").add_argument("key", choices=("end", "home", "sysrq", "esc", "ret"))
    subs.add_parser("stop")
    args = cli.parse_args()
    check(Path.cwd() == ROOT and Path.home() == BASE / "home", "Run bash research/env.sh in app/")
    folder = session(args.label)
    if args.op == "boot":
        return boot(folder, args)
    with monitor(folder) as (send, size):
        if args.op == "stop":
            send("quit")
        elif args.op == "shot":
            print(capture(send, folder, args.name, args.format).relative_to(ROOT))
        elif args.op == "key":
            send("send-key", keys=[{"type": "qcode", "data": args.key}])
        else:
            touch(send, size, args.points)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError) as error:
        sys.exit(f"Guest • {error}")
