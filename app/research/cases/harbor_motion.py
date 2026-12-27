"""Post-review probe of the two vermilion marks on the four known illustrations."""
import argparse
from pathlib import Path

from research.cases.harbor import Bench, SMALL, WIDE, SHIFT
from research.quick import session


def bounds(q, bench):
    """Split an isolated mark from the illustration using the source canvas geometry."""
    x, y, w, h = bench.node("proof")["rect"]
    design_w, design_h, unit = (320, 240, 5) if bench.ledger else (300, 210, 4)
    scale = min(w / design_w, h / design_h)
    origin_x = x + (w - design_w * scale) / 2
    origin_y = y + (h - design_h * scale) / 2
    image = q.grab()
    groups = {"drawing": [], "register": []}
    for j in range(round(y), round(y + h)):
        for i in range(round(x), round(x + w)):
            r, g, b, a = image.pixelColor(i, j).getRgb()
            if a <= 200 or not (r > 130 and r > g + 54 and r > b + 50):
                continue
            u, v = (i + .5 - origin_x) / scale, (j + .5 - origin_y) / scale
            if bench.ledger:
                mark = u > 204
            elif bench.page == 18:
                mark = u > 220 and v < 90
            else:
                mark = u > 214 and v < 99
            groups["register" if mark else "drawing"].append((i + .5, j + .5))
    assert all(len(points) > 3 for points in groups.values())
    return unit * scale, {name: tuple((min(z) + max(z)) / 2 for z in zip(*points))
                          for name, points in groups.items()}


def probe(source, size):
    with session(source, *size) as q:
        bench = Bench(q, None)
        errors = []
        for page, (dx, dy) in SHIFT.items():
            bench.navigate(page)
            unit, first = bounds(q, bench)
            bench.adjust((-dx, -dy))
            same, final = bounds(q, bench)
            assert same == unit
            for group in first:
                error = [abs(b - a + step * unit)
                         for a, b, step in zip(first[group], final[group], (dx, dy))]
                errors.extend(error)
                print(size, page, group, "absolute pixel error", [round(e, 3) for e in error])
            bench.save()
        print("maximum", max(errors))
        return max(errors)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    args = cli.parse_args()
    for size in [SMALL, WIDE]:
        probe(args.source, size)
