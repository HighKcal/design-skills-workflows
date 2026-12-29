"""Validate a reviewer's single Qt editor action without starting Qt."""
import re

from lab import check

IME_ACTIONS = ("text", "preedit", "compose")
KEYS = {"SPACE": "space", "ENTER": "Return", "ESC": "Escape", "TAB": "Tab",
        "BACKSPACE": "BackSpace", "DELETE": "Delete", "UP": "Up", "DOWN": "Down",
        "HOME": "Home", "END": "End", "LEFT": "Left", "RIGHT": "Right",
        "PAGEUP": "Prior", "PAGEDOWN": "Next"}
KEY = re.compile(r"(?:CTRL\+)?(?:SHIFT\+)?(?:[A-Z0-9]|F[1-9]|F1[012]|" + "|".join(KEYS) + ")")


def size(value):
    check(type(value) is list and len(value) == 2 and all(type(n) is int for n in value)
          and 100 <= value[0] <= 2048 and 100 <= value[1] <= 1080, "Check editor size")


def validate(action, viewport):
    check(type(action) is dict and len(action) == 1, "One action per step")
    op, arg = next(iter(action.items()))
    if op in ("click", "move"):
        check(type(arg) is list and len(arg) == 2 and all(type(n) is int for n in arg)
              and arg != [0, 0] and 0 <= arg[0] < viewport[0] and 0 <= arg[1] < viewport[1],
              "Use a non-null point inside the editor")
    elif op == "key":
        check(type(arg) is str and KEY.fullmatch(arg), "Unsupported key")
    elif op in IME_ACTIONS:
        if op == "compose":
            check(type(arg) is dict and set(arg) == {"commit", "preedit"}
                  and all(type(v) is str and v for v in arg.values()),
                  "Use one commit and one new preedit")
            value = arg["commit"] + arg["preedit"]
        else:
            value = arg
        check(type(value) is str and len(value) <= 512 and (value or op == "preedit")
              and value.isprintable(), "Use a short single line of synthetic text")
    elif op == "resize":
        size(arg)
    elif op == "wait":
        check(type(arg) is int and 1 <= arg <= 5000, "Expected 1 to 5000 ms")
    else:
        raise ValueError("Unsupported editor action")
    return op, arg
