"""Recover the two authored stage studies without duplicating the five room drawings."""
import argparse
import hashlib
import json
from pathlib import Path

from lab import ROOT, check
from research.compose.run import local
from research.qt_stage import record
from research.xdisplay import new_destination

HERE = Path("research/cases/han_kan")
ROOM = "6bf09e3d7d8042bc1c8843a594730c9922b2a089530b0dff7409e52c474c5741"
STREET = "4f9f949a17ad1c8a0949962a359765e6512c48ce865043089721226f75b0b530"


def studies():
    final = local("examples/han-kan/Main.qml").read_text()
    room = local(HERE / "Room.qml.in").read_text()
    for name, end in (("Emblem", "PrintedLine"), ("Interior", "LabelText")):
        at = final.index(f"    component {name}:")
        code = final[at:final.index(f"    component {end}:", at)].rstrip()
        if name == "Interior":
            code = code.replace("                    c.translate(24,11)\n"
                                "                    c.scale(0.956,0.956)\n", "")
        room = room.replace(f"@@{name.upper()}@@", code)
    street = local(HERE / "Street.qml").read_bytes()
    check(hashlib.sha256(room.encode()).hexdigest() == ROOM, "Room study changed")
    check(hashlib.sha256(street).hexdigest() == STREET, "Street study changed")
    return {"rooms": room.encode(), "street": street}


def replay(destination, *, x11=False):
    check(Path.cwd() == ROOT, "Run from app/")
    out = new_destination(destination)
    actions = [{"key": f"F{i}"} for i in (2, 3, 4, 5, 6, 1)]
    for name, source in studies().items():
        folder = out / name
        folder.mkdir(parents=True)
        path = folder / "Main.qml"
        path.write_bytes(source)
        frames = folder / "views"
        record(path, frames, [1120, 720], actions, x11=x11)
        rows = [json.loads(s) for s in (frames / "steps.jsonl").read_text().splitlines()]
        outputs = [r["output"] for r in rows]
        check(len(rows) == 7 and len(set(outputs)) == 6 and outputs[0] == outputs[-1],
              "Expected six distinct slides and a return to the first one")
        for row in rows[1:]:
            check(row["frames"] and set(row["frames"]) == {row["output"]},
                  "Check missing or intermediate frames")
        print(name, sum(len(r["frames"]) for r in rows), frames.relative_to(ROOT))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--x11", action="store_true")
    args = parser.parse_args()
    replay(args.destination, x11=args.x11)
