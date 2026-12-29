"""Prepare a local web-play replay, omitting preference and free-form observations."""
import argparse
import json
from pathlib import Path

from lab import ROOT, check
from research.glance import directory
from research.firstlook import CHOICES
from research.web_record import read, session, stamp


def plan(folder):
    folder = directory(folder)
    meta, _, issues, digest = session(folder)
    raw = read(ROOT / ".local/.web-play" / folder.name / "record.ndjson")
    check(stamp(raw) == digest, "검증한 이력과 달라졌습니다.")
    preference = folder / "preference.md"
    if preference.exists():
        choice, saved, reason = read(preference).decode().split("\n", 2)
        check(choice in CHOICES and saved == digest and reason.strip(),
              "선택 시점 이력 확인")
    actions = [[], []]
    # session() checked ordering, source digests, coordinates and each shown file.
    previous = None
    for row in map(json.loads, raw.splitlines()):
        kind = row["type"]
        if kind == "intent" and row["op"] != "finish":
            step = {"op": row["op"], "values": row["values"]}
            if row["op"] != "start":
                step["gap"] = row["at"] - previous
                check(0 <= step["gap"] <= 2**31-1, "대기 구간 확인")
                step["seen"] = row["previous"]["digest"]
            actions[row["variant"]-1].append(step)
        elif kind in ("before", "frame"):
            stage = row.get("stage", "before")
            step[stage] = row["digest"]
            if stage == "after":
                previous = row["at"]
        elif kind == "touch":
            step["events"] = [
                [e["type"] if e["trusted"] else "click-untrusted", e.get("target")]
                for e in row["report"]["events"]
                if e["type"] == "click" or (e["trusted"] and e["type"] in
                                            {"touchstart", "touchend", "touchcancel", "pointercancel"})
            ]
    return {**{k: meta[k] for k in ("engine", "size", "version", "digests")},
            "actions": actions, "issues": issues}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    try:
        print(json.dumps(plan(parser.parse_args().folder)))
    except (OSError, ValueError, KeyError, TypeError, IndexError, AttributeError):
        raise SystemExit("두 안의 원본, 입력과 장면 기록을 확인하세요.") from None
