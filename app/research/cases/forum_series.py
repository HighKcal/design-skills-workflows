"""Run a complete four-environment series in separate Qt processes for one delivery."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from itertools import product
import json
from pathlib import Path
import subprocess

from lab import ROOT, check
from research.cases.forum_frames import SMALL, LARGE
from research.cases.forum_play import TRIALS, controls
from research.xdisplay import new_destination


def conditions():
    return product((True, False), ("offscreen", "xcb"), (SMALL, LARGE), TRIALS)


def place(target, observe, platform, viewport, route):
    return target / ("watch" if observe else "plain") / platform / str(viewport[0]) / route


def job(source, target, observe, platform, viewport, route):
    destination = place(target, observe, platform, viewport, route)
    command = ["bash", "research/env.sh", "qt", "-m", "research.cases.forum_play",
               str(source), str(destination), "--route", route]
    if not observe:
        command.append("--no-watch")
    if platform == "xcb":
        command.append("--x11")
    if viewport == LARGE:
        command.append("--wide")
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, timeout=180)
    row = {"folder": str(destination.relative_to(target)), "status": result.returncode}
    if result.stderr:
        row["stderr"] = result.stderr
    if not result.returncode:
        row["result"] = json.loads(result.stdout)
    else:
        row["stdout"] = result.stdout
    return row


def series(source, target, workers):
    controls(source)
    target = new_destination(target)
    check(1 <= workers <= 4, "Use one to four independent processes")
    target.mkdir(parents=True)
    errors = []
    with (target / "runs.jsonl").open("x") as output, ThreadPoolExecutor(workers) as pool:
        futures = [pool.submit(job, source, target, *args) for args in conditions()]
        for future in futures:
            row = future.result()
            print(json.dumps(row, ensure_ascii=False), file=output, flush=True)
            if row["status"]:
                errors.append(row["folder"])
    check(not errors, "Check failed runs in runs.jsonl " + ", ".join(errors))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    parser.add_argument("--workers", type=int, default=1)
    args = parser.parse_args()
    series(args.source, args.target, args.workers)
    print(args.target / "runs.jsonl")


if __name__ == "__main__":
    main()
