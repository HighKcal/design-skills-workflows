"""Single game. L/R refer to the current seats. P/W resize the same match."""
from itertools import zip_longest
import sys

Y, B = "유자", "밤톨"
CASES = {"A": "LLLLL U RL LLLL LRLRLRLR RR LR U L L W L U R RR",
         "B": "RRRRR LLLLLL W U R", "C": "LRLRLRLRR U L", "D": "LLR W U L"}


def trace(script):
    """Generate one row per event. Accept a point only for the occupant before that tap."""
    script = "".join(script.split())
    if set(script) - set("LRPUW"):
        raise ValueError("unknown action")
    points, size = [], "P"
    won, left, right = "-", Y, B
    for event in "I" + script:
        if event in ("L", "R") and won == "-":
            points.append(left if event == "L" else right)
        elif event == "U":
            if points:
                points.pop()
        elif event in ("P", "W"):
            size = event
        scores = {Y: points.count(Y), B: points.count(B)}
        hi, lo = max(scores.values()), min(scores.values())
        left, right = (B, Y) if hi >= 5 else (Y, B)
        won = max(scores, key=scores.get) if hi >= 11 and hi - lo >= 2 else "-"
        phase = len(points) - 20 if lo >= 10 else len(points) // 2
        serve = (B, Y)[phase % 2] if won == "-" else "-"
        yield f"{event} {size} {left} {scores[left]} {right} {scores[right]} {serve} {won}"


def check(script, rows):
    for n, (exp, got) in enumerate(zip_longest(trace(script), rows)):
        a, b = (exp or "").split(), (got or "").split()
        # Retaining a server's name after the game is unspecified.
        if len(a) == len(b) == 8 and a[-1] != "-" and b[-2] in (Y, B):
            b[-2] = "-"
        if a != b or exp is None or got is None:
            raise ValueError(f"{n}: expected {exp!r}, got {got!r}")


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3) or len(sys.argv) == 3 and sys.argv[2] != "--check":
        sys.exit("python3 -B -m research.cases.rally A|B|C|D|LRUWP... [--check < observations]")
    script = CASES.get(sys.argv[1], sys.argv[1])
    if len(sys.argv) == 2:
        print(*trace(script), sep="\n")
    else:
        check(script, sys.stdin)
        print("OK")
