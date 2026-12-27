"""Check taps, timing and UTF-16 editing ranges before starting flutter_tester."""
import math
import re

from lab import check

KEYS = {"TAB", "SPACE", "ENTER", "ESCAPE", "LEFT", "RIGHT", "UP", "DOWN", "HOME", "END",
        "PAGEUP", "PAGEDOWN", "DELETE", "BACKSPACE", "A"}


def edit(value):
    check(type(value) is dict and set(value) <= {"text", "selection", "composing"}
          and type(value.get("text")) is str, "Send a full editing value")
    offsets = {0}
    n = 0
    for char in value["text"]:
        check(not 0xd800 <= ord(char) <= 0xdfff, "Unpaired surrogate")
        n += 1 + (ord(char) > 0xffff)
        offsets.add(n)
    for key in ("selection", "composing"):
        if key not in value:
            continue
        span = value[key]
        check(type(span) is list and len(span) == 2
              and all(type(i) is int and i in offsets for i in span), "Invalid UTF-16 range")
        if key == "composing":
            check(span[0] < span[1], "Expected nonempty composing text")


def number(value):
    return type(value) in (float, int) and math.isfinite(value)


def viewport(size, dpr):
    check(type(size) is list and len(size) == 2 and all(type(i) is int and 100 <= i <= 2048
          and int(i*dpr) == i*dpr <= 4096 for i in size), "Invalid physical or logical size")
    return size


def plan(width, height, dpr, actions):
    check(number(dpr) and 1 <= dpr <= 4, "Expected pixel ratio 1–4")
    viewport([width, height], dpr)
    if actions is None:
        actions = [{"shot": "initial"}]
    check(type(actions) is list, "Expected an array of actions")
    job = dict(size=[width, height], dpr=dpr, actions=actions)
    shots = {}
    scale, keyboard = 1, 0
    safe = [0, 0, 0, 0]
    down = reduced = False
    brightness = "light"
    for event in actions:
        check(type(event) is dict and len(event) == 1, "Expected one action per row")
        op, value = next(iter(event.items()))
        if op in ("tap", "longPress", "down", "move", "drag"):
            check(type(value) is list and len(value) == (5 if op == "drag" else 2)
                  and all(number(i) for i in value), "Invalid coordinates")
            for x, y in [value[:2], *([value[2:4]] if op == "drag" else [])]:
                check(0 <= x < width and 0 <= y < height, "Outside viewport")
            if op == "drag":
                check(type(value[4]) is int and 20 <= value[4] <= 10000, "Drag needs 20–10000 ms")
            check(down == (op == "move"), "One touch at a time")
            down = op in ("down", "move")
        elif op in ("up", "cancel"):
            check(down and value is True, "No touch to end")
            down = False
        elif op == "resize":
            width, height = viewport(value, dpr)
        elif op == "keyboard":
            check(number(value) and 0 <= value < height, "Invalid keyboard inset")
            keyboard = value
        elif op == "safe":
            check(type(value) is list and len(value) == 4 and all(number(i) and i >= 0
                  for i in value), "Invalid view padding")
            safe = value
        elif op == "fontScale":
            check(number(value) and .5 <= value <= 3, "Invalid text scale")
            scale = value
        elif op == "reducedMotion":
            check(type(value) is bool, "Expected a boolean")
            reduced = value
        elif op == "brightness":
            check(value in ("dark", "light"), "Invalid brightness")
            brightness = value
        elif op in ("pump", "settle"):
            check(type(value) is int and 1 <= value <= 10000, "Use 1–10000 ms")
        elif op == "key":
            check(type(value) is str and value.removeprefix("SHIFT+") in KEYS, "Unsupported key")
        elif op == "edit":
            edit(value)
        elif op == "imeAction":
            check(value in ("done", "go", "search", "send", "next", "previous", "newline"),
                  "Unsupported input action")
        elif op == "shot":
            check(type(value) is str and re.fullmatch(r"[A-Za-z0-9_-]{1,64}", value)
                  and value not in shots and value != "trace", "Invalid or repeated capture name")
            shots[value] = dict(size=[width, height], pixels=[int(i*dpr) for i in (width, height)],
                                dpr=dpr, fontScale=scale, keyboard=keyboard,
                                safe=safe, reducedMotion=reduced, brightness=brightness)
        else:
            raise ValueError(f"Unsupported action {op}")
        check(safe[0] + safe[2] < width and safe[1] + max(safe[3], keyboard) < height,
              "Insets cover viewport")
    check(not down, "End the touch first")
    check(shots, "Include a shot to inspect the result")
    return job, shots
