"""Expose one slide and one channel at a time for independent reading.

voice prints only text between Korean curly double quotes in the notes.
reading prints stored shape text, picture descriptions and tables, without notes.
Neither is an audio recording, screen reader, reading-order test or rendering.
"""
import argparse
import json
from pathlib import Path
import re
import sys

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools.inspection.inspect_deck import inspect_deck
from tools.render import local


def utterances(notes):
    body = re.split(r"(?m)^\s*Sources\s*$", "\n".join(notes), maxsplit=1)[0]
    pieces = re.findall(r"“([^“”]*)”", body)
    if (not pieces or not all(text.strip() for text in pieces)
            or body.count("“") != len(pieces) or body.count("”") != len(pieces)):
        raise ValueError("발화를 분리할 수 없음. 실제로 읽을 대목을 따로 확인하세요.")
    return pieces


def channel(slides, number, mode):
    if number < 1 or number > len(slides):
        raise ValueError("발표 순서 번호를 확인하세요.")
    slide = slides[number - 1]
    if slide["hidden"]:
        raise ValueError("기본 상영에서 숨긴 장입니다.")
    if mode == "voice":
        return utterances(slide["notes"])
    if mode != "reading":
        raise ValueError(mode)
    if (slide["charts"] or slide["merges"] or slide.get("connections")
            or any("hiddenBy" in obj for obj in slide["objects"])):
        raise ValueError("차트, 병합, 연결선 또는 숨김 개체가 있어 별도 검토가 필요합니다.")
    return {"text": slide["text"], "descriptions": [x["descr"] for x in slide["pictures"]],
            "tables": slide["tables"]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("deck", type=Path)
    parser.add_argument("mode", choices=["voice", "reading"])
    parser.add_argument("number", type=int)
    cli = parser.parse_args()
    try:
        data = channel(inspect_deck(local(cli.deck))["slides"], cli.number, cli.mode)
        print(json.dumps(data, ensure_ascii=False, indent=2))
    except (ValueError, OSError) as exc:
        sys.exit(f"별도 검토 필요 • {exc}")
