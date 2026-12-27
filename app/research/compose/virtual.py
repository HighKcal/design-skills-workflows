"""Xvfb-only worker for window.py, copied into a fresh, private mount namespace."""
import json
import os
from pathlib import Path
from subprocess import check_output, Popen, CalledProcessError, TimeoutExpired
import sys
import time

from PIL import ImageGrab


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def xdo(*args):
    return check_output(["/usr/bin/xdotool", *map(str, args)], timeout=4, text=True).strip()


def replay(work, process):
    def alive():
        require(process.poll() is None, "The Compose process exited early")

    def until(probe, message, seconds=4):
        deadline = time.monotonic() + seconds
        while True:
            alive()
            value = probe()
            if value:
                return value
            require(time.monotonic() < deadline, message)
            time.sleep(.04)

    job = json.loads((work / "actions.json").read_text())
    ready = work / "ready"
    api = until(lambda: ready.read_text().strip() if ready.is_file() else "",
                "Window did not render", 15)
    require(api in ("SOFTWARE", "SOFTWARE_FAST"), "Unexpected rendering backend " + api)

    def find():
        try:
            return xdo("search", "--onlyvisible", "--name", "^" + job["title"] + "$")
        except CalledProcessError:
            return None

    window = until(find, "Window not visible")
    require(window.isnumeric() and xdo("getwindowpid", window) == str(process.pid),
            "Expected exactly one window owned by the new Compose process")

    def geometry():
        record = xdo("getwindowgeometry", "--shell", window)
        values = dict(line.split("=", 1) for line in record.splitlines())
        return tuple(int(values[k]) for k in ("X", "Y", "WIDTH", "HEIGHT"))

    def placed():
        x, y, w, h = geometry()
        return x >= 0 and y >= 0 and x + w <= 2304 and y + h <= 2304 and [w, h] == size

    def settled():
        until(placed, "Window size mismatch")
        time.sleep(.2)

    def key(combo):
        special = {"PAGEUP": "Prior", "PAGEDOWN": "Next", "ENTER": "Return",
                   "SPACE": "space", "BACKSPACE": "BackSpace"}
        parts = combo.split("+")
        name = parts.pop()
        name = special.get(name, name.lower() if len(name) == 1 else name.capitalize())
        chord = "+".join([*(p.lower() for p in parts), name])
        xdo("key", "--delay", 20, chord)

    size = job["size"]
    settled()
    xdo("windowfocus", "--sync", window)
    # Start clear of the client. Preserve the pointer between subsequent actions.
    xdo("mousemove", 2290, 2290)

    def move(x, y):
        xdo("mousemove", "--window", window, x, y)

    for event in job["actions"]:
        op, value = next(iter(event.items()))
        alive()
        require(placed(), "Unexpected window movement or clipping")
        if op in ("click", "move", "mouseDrag"):
            move(*value[:2])
            if op == "click":
                xdo("click", 1)
            elif op == "mouseDrag":
                x, y, x2, y2 = value
                xdo("mousedown", 1)
                try:
                    time.sleep(job["press_ms"] / 1000)
                    for i in range(1, 13):
                        move(round(x + (x2 - x) * i / 12), round(y + (y2 - y) * i / 12))
                        time.sleep(.016)
                finally:
                    xdo("mouseup", 1)
        elif op == "key":
            key(value)
        elif op == "resize":
            size = value
            xdo("windowsize", window, *size)
            settled()
        elif op == "wait":
            time.sleep(value / 1000)
        elif op == "shot":
            x, y, w, h = geometry()
            image = ImageGrab.grab(bbox=(x, y, x + w, y + h), xdisplay=os.environ["DISPLAY"])
            require(image.size == (w, h), "Window capture size mismatch")
            image.save(work / "shots" / (value + ".png"))
        else:
            raise ValueError(op)
        if op not in ("wait", "shot", "resize"):
            time.sleep(.08)
    alive()


if __name__ == "__main__":
    base = Path(__file__).parent
    # Never fall back to a shared graphical session.
    require(os.environ.get("DISPLAY") == ":99" and os.environ.get("PRIVATE_XVFB") == str(base)
            and (base / "socket" / "studio").is_file() and (base / "socket" / "studio").samefile("/tmp/studio"),
            "Launch through research.compose.window in a fresh private display")
    with Popen(sys.argv[1:]) as owner:
        try:
            replay(base, owner)
        finally:
            owner.terminate()
            try:
                owner.wait(timeout=4)
            except TimeoutExpired:
                owner.kill()
