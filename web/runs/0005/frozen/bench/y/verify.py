"""Cross-check the supplied tracings, reflected measurements and private answer key."""

import json
import re
from pathlib import Path


def check(ok, message):
    if not ok:
        raise ValueError(message)


def main():
    folder = Path(__file__).parent
    facts = json.loads((folder / "facts.json").read_text(encoding="utf-8"))
    request = (folder.parent.parent / "brief" / "y" / "request.txt").read_text(encoding="utf-8")
    checks = (folder / "checks.md").read_text(encoding="utf-8")
    width, height = facts["leaf_width"], facts["leaf_height"]
    unit, ys = facts["unit"], facts["band_y"]
    check(unit == "mm" and ys == [i * height / 4 for i in range(5)], "units or band levels")
    check(facts["finished_wh"] == [2 * width, height], "finished dimensions")
    check(facts["joining_edges"] == ["left", "right"], "joining edges")
    for phrase in (
        facts["shop"], facts["veneer"], f"{width} {unit} wide by {height} {unit} high",
        facts["leaf_1"], f'{facts["top"]} at the top and {facts["bottom"]} at the bottom',
        "left or right long edge as the centre seam",
        facts["leaf_2"].replace("the joining edge", "that edge"), "no gap or trimming",
        "from the top left, x to the right and y down", f'about {facts["approx_band_width"]} {unit} wide',
        "y = " + ", ".join(map(str, ys[:-1])) + " and " + str(ys[-1]),
        "from the hinge to the knot centres", "between the knot centres",
        "between the band centres halfway down the lid", "downloaded .txt", "all three checks in mm",
    ):
        check(phrase in request, f"missing or changed request fact: {phrase}")

    header = "Sleeve    Band x readings    Knot x y\n"
    check(request.count(header) == 1, "tracing table header")
    rows = request.split(header)[1].split("\n\n")[0].splitlines()
    sleeves = []
    for row in rows:
        code, *numbers = row.split()
        check(re.fullmatch(r"F\d\d", code) and len(numbers) == 7, row)
        xs = list(map(int, numbers))
        check(all(0 < x < width for x in xs[:6]) and 0 < xs[-1] < height, row)
        sleeves.append({"id": code, "band_x": xs[:5], "knot_xy": xs[5:]})
    check(sleeves == facts["sleeves"] and len({s["id"] for s in sleeves}) == 4, "sleeve mismatch")

    expected, answer_rows, clues = [], [], {}
    labels = {"left": "왼쪽", "right": "오른쪽"}
    for sleeve in sleeves:
        code, band = sleeve["id"], sleeve["band_x"]
        x, y = sleeve["knot_xy"]
        check(band[2] in (min(band), max(band)) and band.count(band[2]) == 1, code)
        clues[band[2] == max(band), y > height / 2] = code
        for edge in facts["joining_edges"]:
            side = "right" if edge == "left" else "left"
            origin = width if side == "right" else 0
            knot, stripe = origin + x, origin + band[2]
            reflected_knot, reflected_stripe = 2 * width - knot, 2 * width - stripe
            gap, mid = abs(reflected_knot - knot), abs(reflected_stripe - stripe)
            expected.append(dict(sleeve=code, edge=edge, leaf_1_side=side, from_hinge=y,
                                 knot_gap=gap, mid_band_gap=mid))
            answer_rows.append(f"| {code} | {labels[edge]} | {labels[side]} | {y} | {gap} | {mid} |")
    check(expected == facts["outcomes"], "one or more reflected measurements differ")
    check(answer_rows == [line for line in checks.splitlines() if line.startswith("| F")], "answer table")
    check(len(clues) == 4 and clues[True, True] == "F18" and clues[False, False] == "F27", "clues")

    def closest(code):
        options = sorted((r for r in expected if r["sleeve"] == code), key=lambda r: r["mid_band_gap"])
        check(options[0]["mid_band_gap"] < options[1]["mid_band_gap"], "ambiguous join")
        return options[0]

    first, second = closest("F18"), closest("F27")
    check((first["edge"], second["edge"]) == ("right", "left"), "chosen seams")
    check(first["from_hinge"] != second["from_hinge"] and
          all(first[k] == second[k] for k in ("knot_gap", "mid_band_gap")), "handoff comparison")
    print(f"OK: {len(sleeves)} tracings, {len(expected)} bookmatches, {len(answer_rows)} answer rows, 2 handoffs")


if __name__ == "__main__":
    main()
