"""Locate two-ink samples in 0009 by turning off one coverage mask at a time on copies."""
import argparse
from dataclasses import asdict
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image

from lab import ROOT, check, signature
from research.android.run import local, run
from research.cases.overprint import PLATES, SIZES, box, exercise, scenario
from research.cases.pigments import crossing

# Each reference is a reviewed delivery. Insert only before combining the two coverages.
# Packed masks store the landscape in the upper byte and the dream in the lower byte.
SWITCHES = {
    "f4c476da43039f07c28f959bb82193860c191aa580b165400361ba3baf80fdcf": (
        "int ink = interpolate(interpolate(paper,indigo,a)", "a = 0;", "b = 0;"),
    "d5f6ec5ca682cec148b3af3efee3863d6e2f6c7205b6f0941fb698c360157da2": (
        "grain=1664525*grain+1013904223;", "key &= 255;", "key &= 65280;"),
    "09f114a5e3fd17ebd19eb48ddcfe5b7e424d8664ec3029bd8bc2ccc96a20e15e": (
        "int both=mix(mix(STOCK,INDIGO,a)", "a = 0;", "b = 0;"),
    "2edfd20c6a3fa5206bb9213a8c2cd32c85b9c1950575e66f78965e1d65e56fe8": (
        "int color=mix(mix(PAPER,INDIGO,a)", "a = 0;", "b = 0;"),
}
STAGES = {"base": (False, False), "lower": (True, False),
          "upper": (False, True), "both": (True, True)}


def switch(raw, stage):
    stamp = sha256(raw).hexdigest()
    check(stamp in SWITCHES and stage in STAGES, "Unknown source or separation")
    anchor, hide_a, hide_b = (v.encode() for v in SWITCHES[stamp])
    lower, upper = STAGES[stage]
    check(raw.count(anchor) == 1, "Check separation point")
    off = (b"" if lower else hide_a) + (b"" if upper else hide_b)
    return raw.replace(anchor, off + anchor)


def read_group(paths, original, size, crop, plates, seen):
    """Require the same fixed paper, each landscape and each directed dream across choices."""
    check(paths["both"].read_bytes() == original.read_bytes(), "Changed full render")
    landscape, dream, direction = plates
    images = []
    for key, part in (("base", "paper"), ("lower", landscape),
                      ("upper", dream + direction), ("both", None)):
        with Image.open(paths[key]) as screen:
            check(screen.size == size and screen.format == "PNG", "Different viewports")
            tile = screen.crop(crop).convert("RGBA")
            check(tile.getextrema()[3][0] == 255, "Transparent paper")
            if part:
                pixels = tile.tobytes()
                check(seen.setdefault(part, pixels) == pixels, f"Check registration • {part}")
            images.append(tile.convert("RGB"))
    return images


def measure(layouts, reference, dest):
    rows = []
    for width, size in SIZES.items():
        crop = box(layouts[str(width)], "edit", size)
        seen = {}
        for i, plates in enumerate(PLATES):
            shot = f"e{i}.png"
            paths = {s: local(dest / s / str(width) / shot) for s in STAGES}
            original = local(reference / str(width) / "cycle" / shot)
            images = read_group(paths, original, size, crop, plates, seen)
            for t in (24, 40):
                value = crossing(*images, threshold=t)
                row = dict(width=width, index=i, threshold=t, **asdict(value))
                x, y = crop[:2]
                row["screen"] = [x+value.point[0], y+value.point[1]] if value.point else None
                rows.append(row)
    return rows


def separate(source, layout, reference, dest, resources, *, verify_only=False):
    """The original replay and its measured paper bounds must already be available."""
    source, layout, reference, dest = map(local, (source, layout, reference, dest))
    check((ROOT / ".local") in dest.parents and (dest.is_dir() if verify_only else not dest.exists()),
          "Check .local/ separation folder")
    exercise(source, layout, reference, resources, verify_only=True)
    raw, layouts = source.read_bytes(), json.loads(layout.read_text())
    for stage in STAGES:
        data = switch(raw, stage)
        path = local(dest / stage / "MainActivity.java")
        if not verify_only:
            path.parent.mkdir(parents=True)
            with path.open("xb") as stream:
                stream.write(data)
        check(path.read_bytes() == data, "Changed mask substitution")
        if not verify_only:
            for w, size in SIZES.items():
                steps, _ = scenario(layouts, w, "cycle")
                run(path, path.parent / str(w), *size, actions=steps, resources=resources)
    samples = measure(layouts, reference, dest)
    proof = {"reference": sha256((reference / "replay.json").read_bytes()).hexdigest(),
             "runs": {name: signature(dest / name) for name in STAGES}, "samples": samples}
    result = local(dest / "samples.json")
    data = json.dumps(proof, indent=2) + "\n"
    if not verify_only:
        with result.open("x") as stream:
            stream.write(data)
    check(result.read_text() == data, "Changed renders or measurement")
    for r in samples:
        if r["threshold"] == 40:
            colours = " ".join("#" + bytes(rgb).hex() for rgb in r["samples"])
            print(r["width"], r["index"], r["screen"], colours or "unresolved")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ("source", "layout", "reference", "dest"):
        cli.add_argument(name, type=Path)
    cli.add_argument("--resources", type=Path, required=True)
    cli.add_argument("--verify-only", action="store_true")
    separate(**vars(cli.parse_args()))
