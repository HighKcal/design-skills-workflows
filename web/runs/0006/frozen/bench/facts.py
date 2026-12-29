"""Rebuild normalized screen and download facts directly from two requests."""
from datetime import date
from itertools import product
import json
from pathlib import Path
import re


HERE = Path(__file__).resolve().parent


def capture(source, pattern):
    match = re.search(pattern, source)
    if not match:
        raise ValueError(f"Check the request against {pattern!r}")
    return match.groups()


def clock(minutes):
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def festival(source):
    title, = capture(source, r"마을에서 ‘(.*?)’라는")
    day, year, month, d, venue = capture(
        source, r"(((?:\d{4}))년 (\d+)월 (\d+)일 토요일), (.*?)에서 열려요")
    assert date(int(year), int(month), int(d)).weekday() == 5
    stops = []
    for place, name, image in [
        ("우물가", "재채기 고래", ["검은 가마솥 뚜껑", "손잡이 위로 국수 가락이 분수처럼"]),
        ("모래밭", "단추 문어", ["고무장갑 두 짝", "여덟 팔로 흰 단추", "남은 두 손가락은 눈"]),
        ("버드나무 아래", "옆걸음 꽃게", ["빨래집게로 달을 집어", "옆으로 슬금슬금"]),
    ]:
        assert re.search(re.escape(place) + r"의? ‘" + name + "’", source)
        assert all(detail in source for detail in image)
        stops.append({"title": name, "location": place, "illustration_details": image})
    departures, = capture(source, r"출발은 (.*?) 세 번입니다")
    starts = [int(hour) * 60 + int(minute or 0)
              for hour, minute in re.findall(r"(\d+)시(?: (\d+)분)?", departures)]
    colors = capture(source, r"출발 순서대로 (\w+색), (\w+색), (\w+색)")
    shapes = capture(source, r"길 이름에 따라 (\w+) 모양과 (\w+) 모양")
    length, walking = map(int, capture(source, r"한 편에 (\d+)분, 다음 자리까지 이동에 (\d+)분"))
    advance, = capture(source, r"출발 (\d+)분 전에")
    assert len(starts) == len(colors) == 3
    assert "고래길은 우물가에서 시작해 모래밭을 거쳐 버드나무 아래로 가고, 꽃게길은 그 반대" in source
    assert "모래밭에선 두 무리가 같이" in source and "정문에는 종이등 여섯 개" in source
    assert "19시 고래길 일정이 먼저" in source and "입장료도 예약도 없고" in source
    event = {"festival": title, "date": day, "venue": venue}
    cases = []
    for (start, color), shape in product(zip(starts, colors), shapes):
        route = shape + "길"
        shows = []
        for i, stop in enumerate(stops if route == "고래길" else reversed(stops)):
            when = start + i * (length + walking)
            shows.append({"title": stop["title"], "location": stop["location"],
                          "start": clock(when), "end": clock(when + length)})
        plan = {**event, "departure": clock(start), "route": route,
                "meeting": {"location": "정문", "time": clock(start - int(advance)),
                            "color": color, "shape": shape},
                "shows": shows}
        cases.append({"id": f"{clock(start)} {route}", "screen": plan, "file": plan})
    assert cases[0]["id"] == "19:00 고래길" and len({c["id"] for c in cases}) == 6
    for left, right in zip(cases[::2], cases[1::2]):
        a, b = (item["screen"]["shows"] for item in (left, right))
        assert a[1] == b[1] and a[1]["location"] == "모래밭"
        assert [s["title"] for s in a] == [s["title"] for s in reversed(b)]
        assert a[-1]["end"] == b[-1]["end"]
    return {"default": cases[0]["id"], "screen_context": {**event, "free_entry": True,
            "reservation_required": False, "illustrations": stops},
            "download": "one UTF-8 TXT for the current selection", "cases": cases}


def studio(source):
    name, day = capture(source, r"room at (.*?)\. For our open studio on (.*?),")
    one, two, three = capture(source, r"run in the order (.*?), (.*?), (.*?)\.")
    patterns = [one, two, three]
    benches = list(capture(source, r"tutors at (.*?), (.*?) and (.*?) respectively\."))
    projects = re.findall(r"^(.+?) — (\d+ × \d+ mm) — (.+)$", source, re.M)
    orders = {}
    for tutor, amounts in re.findall(r"^(\w+) — (\d+ [^\n]+)$", source, re.M):
        pairs = [amount.split(" ", 1) for amount in amounts.split(", ")]
        orders[tutor] = {pattern: int(qty) for qty, pattern in pairs}
        assert len(orders[tutor]) == 2 and set(orders[tutor]) <= set(patterns)
    sessions = re.findall(r"^(\d\d:\d\d) — (.+)$", source, re.M)
    assert len(projects) == len(sessions) == len(orders) == 3
    assert "Open on Pocket ledger for the 09:20 session" in source
    cases = []
    for (project, size, drawers), (session, placement) in product(projects, sessions):
        codes = dict(zip(patterns, drawers.split(", "), strict=True))
        tutors = placement.split(", ")
        assert set(tutors) == set(orders)
        pull = [{"drawer": codes[p], "pattern": p,
                 "sheets": sum(order.get(p, 0) for order in orders.values())}
                for p in patterns]
        drops = []
        for bench, tutor in zip(benches, tutors, strict=True):
            items = [{"drawer": codes[p], "pattern": p, "sheets": n}
                     for p, n in orders[tutor].items()]
            drops.append({"bench": bench, "tutor": tutor, "items": items,
                          "subtotal": sum(i["sheets"] for i in items)})
        total = sum(item["sheets"] for item in pull)
        assert total == sum(drop["subtotal"] for drop in drops) == 54
        for row in pull:
            assert row["sheets"] == sum(i["sheets"] for drop in drops
                                        for i in drop["items"] if i["drawer"] == row["drawer"])
        screen = {"session": session, "project": project, "cut_size": size,
                  "pull": pull, "grand_total": total, "drops": drops}
        cases.append({"id": f"{project} {session}", "screen": screen,
                      "file": {"studio": name, "date": day, **screen}})
    assert cases[0]["id"] == "Pocket ledger 09:20" and len({c["id"] for c in cases}) == 9
    return {"default": cases[0]["id"], "screen_context": {"studio": name, "date": day},
            "download": "one UTF-8 TXT for the current selection", "cases": cases}


def verify():
    expected = json.loads((HERE / "expected.json").read_text(encoding="utf-8"))
    for job, restore in (("x", festival), ("y", studio)):
        brief = (HERE.parent / "brief" / job / "request.txt").read_text(encoding="utf-8")
        cases = restore(brief)["cases"]
        assert {row["id"]: row["file"] for row in cases} == expected[job]
        print(job, len(cases), "matched")
    a, b = (expected["x"]["20:20 " + name] for name in ("꽃게길", "고래길"))
    assert a["shows"][0]["location"] == b["shows"][-1]["location"] == "버드나무 아래"
    assert a["meeting"]["shape"] != b["meeting"]["shape"]
    a, b = (expected["y"]["Atlas case " + when] for when in ("11:40", "14:10"))
    assert a["pull"] == b["pull"]
    for u, v in zip(a["drops"], b["drops"], strict=True):
        assert u["bench"] == v["bench"] and u["tutor"] != v["tutor"] and u["items"] != v["items"]


if __name__ == "__main__":
    verify()
