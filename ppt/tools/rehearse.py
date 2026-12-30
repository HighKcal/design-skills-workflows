"""Stress-test timed Korean speaker notes. Only count an explicitly marked script.

Use one [m:ss~m:ss] per visible slide, “spoken lines” and [5초 directions].
For a slide with no host speech use [진행자 침묵] and at least one positive timed action.
Treat all durations as assumptions. No speech, audience or device is simulated.
"""
import argparse
import json
import math
from pathlib import Path
import re
import sys

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools.inspection.inspect_deck import inspect_deck
from tools.render import local

CLOCK = re.compile(r"\[(\d+):([0-5]\d)\s*[~–-]\s*(\d+):([0-5]\d)\]")
TOKEN = re.compile(r"“([^“”]+)”|\[([^\[\]]+)\]")
DURATION = re.compile(r"(?<![\d.,~–-])\b(\d+)\s*초")
SYLLABLE = re.compile("[가-힣]")


def cue(text):
    """Return explicit durations, syllables and uncounted instructions. Refuse unknown syntax."""
    text = re.split(r"(?m)^\s*Sources\s*$", text, maxsplit=1)[0].strip()
    script = re.sub(r"^Notes\s*\n", "", text).strip()
    clock = CLOCK.match(script)
    if not clock:
        raise ValueError("시작과 끝 시각 [분:초~분:초] 필요")
    a, b, c, d = map(int, clock.groups())
    start, end = 60 * a + b, 60 * c + d
    if end <= start:
        raise ValueError("종료 시각 확인 필요")
    speech, actions, waits = [], [], []
    silent = False
    cursor = clock.end()
    for token in TOKEN.finditer(script, cursor):
        if script[cursor:token.start()].strip():
            raise ValueError("큰따옴표와 지시문 밖의 원고 확인 필요")
        cursor = token.end()
        word, direction = token.groups()
        if word:
            if not SYLLABLE.search(word) or any(ch.isalnum() and not SYLLABLE.match(ch) for ch in word):
                raise ValueError("숫자나 약어는 소리 내어 말할 한글로 적어 주세요")
            if re.search(r"[%‰+&@=$#/\[\]]", word):
                raise ValueError("기호의 실제 발음을 한글로 적어 주세요")
            speech.append(word.strip())
            continue
        if any(ch in direction for ch in '“”"') or CLOCK.fullmatch(token.group()):
            raise ValueError("지시문과 발화, 두 번째 시각을 구분하세요")
        if direction.strip() == "진행자 침묵":
            if silent:
                raise ValueError("진행자 침묵 표시는 한 번만 씁니다")
            silent = True
            continue
        marked = DURATION.findall(direction)
        if (len(marked) > 1 or re.search(r"\d\s*[~–-]\s*\d+\s*초", direction)
                or re.search(r"\d\s*분|\d[\d.,~–-]*\s*초", DURATION.sub("", direction))):
            raise ValueError("대기 시간은 한 지시문에 정수 초로 한 번만 적으세요")
        if marked:
            waits.append(int(marked[0]))
        else:
            actions.append(direction)
    if silent and (speech or not any(waits)):
        raise ValueError("진행자 침묵 장에는 발화 없이 양의 초 단위 대기 시간이 필요합니다")
    if script[cursor:].strip() or not (speech or silent):
        raise ValueError("발화 전체를 “ ”로 표시하세요")
    return {"start": start, "end": end, "seconds": end - start,
            "syllables": sum(len(SYLLABLE.findall(line)) for line in speech),
            "marked_pauses": waits, "untimed_directions": actions}


def schedule(slides, rates, extra=None):
    """Positive margins are time left for unscripted actions, never a pass verdict."""
    if not rates or any(not math.isfinite(r) or r <= 0 for r in rates):
        raise ValueError("양의 초당 한글 음절 수를 가정하세요")
    onscreen = [s for s in slides if not s["hidden"]]
    if not onscreen:
        raise ValueError("기본 상영 장 없음")
    if extra is None:
        extra = [0] * len(onscreen)
    if len(onscreen) != len(extra) or any(not math.isfinite(t) or t < 0 for t in extra):
        raise ValueError("보이는 장별로 추가 시간을 0 이상으로 지정하세요")
    start, rows = 0, []
    for page, reserve in zip(onscreen, extra, strict=True):
        try:
            record = cue("\n".join(page["notes"]))
            if record["start"] != start:
                raise ValueError("앞 장과 시간 간격 또는 겹침")
        except ValueError as exc:
            raise ValueError(f"{page['number']}장 • {exc}") from exc
        start = record["end"]
        fixed = reserve + sum(record["marked_pauses"])
        margins = [round(record["seconds"] - fixed - record["syllables"] / rate, 2) for rate in rates]
        rows.append({"slide": page["number"], **record, "reserve": reserve, "margin_seconds": margins})
    total = sum(r["syllables"] for r in rows)
    pauses = sum(sum(r["marked_pauses"]) for r in rows)
    return {"scope": "명시한 한글 대사·대기와 사용자 가정만 계산함. 시간 미지정 동작과 전환, 실제 응답은 별도 확인.",
            "rates": rates, "hidden": [p["number"] for p in slides if p["hidden"]],
            "slides": rows, "allocated_seconds": start, "syllables": total, "pause_seconds": pauses,
            "unallocated_seconds": [round(start - pauses - sum(extra) - total / rate, 2)
                                    for rate in rates]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("deck", type=Path)
    parser.add_argument("--rates", nargs="+", type=float, required=True,
                        help="Assumptions in spoken Hangul syllables per second")
    parser.add_argument("--extra", nargs="+", type=float,
                        help="Extra seconds per visible slide for responses and unscripted actions")
    cli = parser.parse_args()
    try:
        print(json.dumps(schedule(inspect_deck(local(cli.deck))["slides"], cli.rates, cli.extra),
                         ensure_ascii=False, indent=2))
    except (OSError, ValueError) as error:
        sys.exit(f"수동 리허설 필요 • {error}")
