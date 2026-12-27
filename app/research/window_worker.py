"""Xvfb-only worker for xdisplay.py, copied into a fresh, private mount namespace."""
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


def reader(pid, title, events):
    """Run only on the private D-Bus session after validating the X window."""
    require(os.getenv("XDG_RUNTIME_DIR") == "/tmp/user" and os.getenv("DBUS_SESSION_BUS_ADDRESS"),
            "Expected the isolated GTK session")
    import gi
    gi.require_version("Atspi", "2.0")
    from gi.repository import Atspi, GLib

    require(Atspi.init() == 0, "Cannot initialize AT-SPI")
    Atspi.set_timeout(2500, 3500)
    ctx = GLib.MainContext.default()

    def flush():
        for _ in range(4096):
            if not ctx.pending():
                return
            ctx.iteration(False)
        raise RuntimeError("AT-SPI event loop did not settle")

    def owner():
        flush()
        desktop = Atspi.get_desktop(0)
        apps = [desktop.get_child_at_index(i) for i in range(desktop.get_child_count())]
        owners = [a for a in apps if a.get_process_id() == pid]
        require(len(owners) == 1 and owners[0].get_child_count() == 1, "Expected one app and frame")
        frame = owners[0].get_child_at_index(0)
        require(frame.get_name() == title, "Unexpected AT-SPI frame")
        return owners[0], frame

    listener = None
    app = None
    pending = []
    failures = []
    kinds = ("object:announcement", "object:state-changed:focused",
             "object:property-change:accessible-name")

    def receive(event, *_):
        # Do not block inside a signal callback. GI callbacks can swallow exceptions.
        try:
            require(event.sender == app and event.type in kinds, "Unexpected AT-SPI event sender or kind")
            require(len(pending) < 4096, "Too many AT-SPI events between captures")
            data = event.any_data
            pending.append(dict(kind=event.type, detail=event.detail1, extra=event.detail2,
                                text=data if isinstance(data, str) else None))
        except Exception as exc:
            if not failures:
                failures.append(exc)

    if events:
        app, _ = owner()
        listener = Atspi.EventListener.new(receive)
        for kind in kinds:
            require(listener.register_with_app(kind, [], app), "Cannot register " + kind)
        flush()

    def snapshot():
        current, frame = owner()
        require(app is None or current == app, "The AT-SPI app changed")
        rows = []

        def visit(node, parent, depth):
            index = len(rows)
            require(index < 4096 and depth < 128, "AT-SPI tree too large")
            node.clear_cache()
            states = sorted(s.value_nick for s in node.get_state_set().get_states())
            # This GI binding only exposes the older name API. Localized names can be empty.
            actions = ([Atspi.Action.get_action_name(node, k)
                        for k in range(Atspi.Action.get_n_actions(node))]
                       if node.get_action_iface() else [])
            label = node.get_name() if parent is not None else ""
            value = Atspi.Text.get_text(node, 0, -1) if node.get_text_iface() else None
            rows.append(dict(parent=parent, role=node.get_role_name(), name=label,
                             states=states, actions=actions, text=value))
            count = node.get_child_count()
            require(count >= 0, "Invalid AT-SPI child count")
            for k in range(count):
                visit(node.get_child_at_index(k), index, depth + 1)

        visit(frame, None, 0)
        if listener is not None:
            flush()
            if failures:
                raise failures[0]
        records = pending.copy()
        pending.clear()
        return rows, records

    return snapshot


def replay(work, process):
    def alive():
        require(process.poll() is None, "The app process exited early")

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
    require(api in job["backends"], "Unexpected rendering backend " + api)

    def find():
        try:
            return xdo("search", "--onlyvisible", "--name", "^" + job["title"] + "$")
        except CalledProcessError:
            return None

    window = until(find, "Window not visible")
    require(window.isnumeric() and xdo("getwindowpid", window) == str(process.pid),
            "Expected exactly one window owned by the new app process")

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
    snapshot = reader(process.pid, job["title"], job["events"]) if job["atspi"] else None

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
            if snapshot:
                nodes, received = snapshot()
                if job["events"]:
                    record = work / "shots" / (value + ".events.json")
                    record.write_text(json.dumps(received, ensure_ascii=False))
                (work / "shots" / (value + ".json")).write_text(json.dumps(nodes, ensure_ascii=False))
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
            "Launch in a fresh private display using --exercise")
    with Popen(sys.argv[1:]) as owner:
        try:
            replay(base, owner)
        finally:
            owner.terminate()
            try:
                owner.wait(timeout=4)
            except TimeoutExpired:
                owner.kill()
