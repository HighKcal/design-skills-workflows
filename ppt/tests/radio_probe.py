"""Build and verify the four artificial teaching conditions. Use bundled Python from ppt/."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import sys

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tools.inspection.inspect_deck import inspect_deck
from tools.render import local, render
from tools.stage_result import validate_delivery
from tools.trial_edit import probe


def marks(page):
    return {line["name"]: [line["start"]["label"], line["start"]["mark"],
                           line["end"]["label"], line["end"]["mark"]]
            for line in page["connections"]}


def compare(dest):
    dest = local(dest)
    if not dest.is_relative_to(local(".work")):
        raise ValueError("Provide a new folder under .work/")
    dest.mkdir(parents=True)
    panels, records = {}, {}
    counts = {"all": [4, 4], "grow": [2, 4], "replace": [2, 2], "reverse": [4, 4]}
    for variant, numbers in counts.items():
        base = dest / variant
        subprocess.run([os.environ["RUNTIME_NODE"], "tests/fixtures/radio.mjs", base, variant],
                       check=True, timeout=120)
        render(base / "out/deck.pptx", base / "actual")
        deck, images = validate_delivery(base)
        pages = inspect_deck(deck)["slides"]
        if len(pages) != 2 or [len(p["connections"]) for p in pages] != numbers:
            raise ValueError("Connector count changed")
        if any("연결점" in item for page in pages for item in page["warnings"]):
            raise ValueError("Missing or ambiguous anchor")
        panels[variant] = pages
        records[variant] = {"arrows": [marks(s) for s in pages],
                            "views": [sha256(f.read_bytes()).hexdigest() for f in images]}

    for left, right, n in [("all", "grow", 1), ("grow", "replace", 0)]:
        if records[left]["views"][n] != records[right]["views"][n]:
            raise ValueError("Common screen mismatch")

    for n in range(2):
        good, bad = panels["all"][n], panels["reverse"][n]
        if {k: v for k, v in good.items() if k != "connections"} != {
                k: v for k, v in bad.items() if k != "connections"}:
            raise ValueError("Inventoried context changes with arrow")
        if records["all"]["views"][n] == records["reverse"]["views"][n]:
            raise ValueError("Control and reversed screens are identical")
        expected = marks(good)
        if expected["2분 이내 경로"] != ["낭독 시간", None, "오늘 생방송", "triangle"]:
            raise ValueError("Forward anchor check failed")
        expected["2분 이내 경로"] = ["낭독 시간", "triangle", "오늘 생방송", None]
        if expected != marks(bad):
            raise ValueError("Reversal not isolated to one edge")

    edit = dest / "edit"
    trial = probe(dest / "grow/out/deck.pptx", edit, 2, "오늘 생방송", "오늘 저녁 생방송")
    expected = [marks(s) for s in panels["grow"]]
    expected[1]["2분 이내 경로"][2] = "오늘 저녁 생방송"
    for mode in ("roundtrip", "scoped"):
        observed = inspect_deck(edit / (mode + ".pptx"))["slides"]
        if expected != [marks(s) for s in observed]:
            raise ValueError(f"Anchors or decorations changed in {mode}")
    evidence = {"conditions": records, "trial": trial}
    (dest / "report.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
    print("표시 조건 네 가지, 공통 화면 두 쌍, 방향 전환과 편집 사본 두 가지 확인")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dest", type=Path)
    compare(parser.parse_args().dest)
