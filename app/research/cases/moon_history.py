"""Prepare two Moonbook histories at the same visible edit. Run from app/."""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageChops

from lab import ROOT, check
from research.android.run import local, run
from research.cases.moon import ORIGINAL, expect, shot, tap, utf16
from research.firstlook import keep


STORIES = {
    "tea": (1, 1, "따뜻할 때 마셔."),
    "dream": (0, 0, ORIGINAL),
    "cloud": (1, 0, "푹 쉬어."),
    "words": (2, 2, "좋은 꿈을 꾸렴."),
}
SIZE = (360, 564)
DRAFT = "내일 또 만나."


def write_line(old, new):
    return [tap((317, 220)), {"select": [0, utf16(old)]}, {"commit": new}]


def plan(story):
    friend, gift, phrase = STORIES[story]
    return {
        "prefix": [
            tap((66 + 112*friend, 334)), tap((66 + 112*gift, 449)),
            *write_line(ORIGINAL, phrase), tap((249, 523)), tap((176, 526)),
            *write_line(phrase, DRAFT), tap((289, 332)), tap((288, 445)),
        ],
        "check": [tap((73, 520))],
    }


def prepare(source, apk, folder, story):
    """Complete one, edit several things, inspect, keep editing, then discard."""
    out = folder / "out"
    out.mkdir(parents=True)
    java = out / "MainActivity.java"
    keep(java, source)
    packet = folder / "opening"
    steps = plan(story)
    script = [
        *steps["prefix"], shot("start"), *steps["check"], shot("check"),
        tap((69, 524)), shot("stay"), *steps["check"], tap((248, 524)), shot("discard"),
    ]
    run(java, packet, *SIZE, script, resources=apk, public_api=True)
    for frame in ("start", "stay"):
        expect(packet, frame, 2, 2, DRAFT, edit=True, size=SIZE)
    for frame in ("check", "discard"):
        expect(packet, frame, *STORIES[story], edit=False, size=SIZE, confirming=frame == "check")
    keep(packet / "steps.json", (json.dumps(steps, ensure_ascii=False, indent=2) + "\n").encode())


def difference(pair, name):
    path = f"opening/{name}.png"
    with Image.open(pair / "A" / path) as a, Image.open(pair / "B" / path) as b:
        return ImageChops.difference(a.convert("RGB"), b.convert("RGB")).getbbox()


def build(source, apk, pair, stories, other=None):
    sources = [local(source), local(other or source)]
    pair, apk = local(pair), local(apk)
    check(not pair.exists() and ROOT / ".local" in pair.parents, "Choose a new folder under .local/")
    check(all(p.name == "MainActivity.java" and p.is_file() for p in sources), "Use Activity sources")
    check(ROOT / ".local" in apk.parents and apk.is_file() and apk.suffix == ".apk", "Use a local APK")
    contents = [source.read_bytes() for source in sources]
    for name, code, story in zip("AB", contents, stories, strict=True):
        prepare(code, apk, pair / name, story)
    result = {name: difference(pair, name) for name in ("start", "check", "stay", "discard")}
    if stories[0] != stories[1]:
        check(result["check"] and result["discard"], "Different stories should reach different pages")
    print("A/B RGB difference bounds", result)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("resources", type=Path)
    cli.add_argument("pair", type=Path)
    cli.add_argument("--stories", nargs=2, choices=STORIES, default=("tea", "dream"))
    cli.add_argument("--second-source", type=Path)
    args = cli.parse_args()
    build(args.source, args.resources, args.pair, args.stories, args.second_source)


if __name__ == "__main__":
    main()
