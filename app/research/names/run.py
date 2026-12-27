"""Render both filename groups twice, then check three ways to reveal full names."""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from lab import ROOT, check
from research.names import render, reveal
from research.xdisplay import new_destination


def counts(cases):
    check(len(cases) == 48, "Expected 45 test conditions and 3 controls")
    return {mode: tuple(sum(pair in case["same"] for case in cases
                           if case["mode"] == mode and case["width"] < 1600)
                        for pair in render.PAIRS)
            for mode in render.MODES}


def execute(destination, *, edges=False):
    target = new_destination(destination)
    with TemporaryDirectory(dir=ROOT / ".local") as name:
        work = Path(name)
        result = work / "result"
        result.mkdir()
        prints = json.loads((render.HERE / "prints.json").read_text())
        observed = {}
        for group, items in [("reports", render.OWN), ("prints", prints)]:
            cases = render.run(result / group, items)
            observed[group] = counts(cases)
            print(group, observed[group], flush=True)
        controls = reveal.run(result / "reveal", prints)
        check(set(controls) == {"hover", "hold", "detail"}, "Missing detail route")
        if edges:
            from research.names.widths import sweep
            sweep(result / "widths", prints)
        target.parent.mkdir(exist_ok=True, parents=True)
        result.rename(new_destination(target))
        return observed


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("destination", type=Path)
    cli.add_argument("--edges", action="store_true")
    args = cli.parse_args()
    execute(args.destination, edges=args.edges)
