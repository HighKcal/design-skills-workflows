"""Compare every recorded audience image and the paired plain run with hand-read cards."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path

from lab import check
from research.cases.forum_frames import differences, read_frames, solid_black
from research.cases.forum_play import controls, program
from research.cases.forum_series import conditions, place
from research.compose.run import local

CARDS = Path(__file__).with_name("forum_cards.json")


def reference(source):
    controls(source)
    digest = hashlib.sha256(local(source).read_bytes()).hexdigest()
    keys = json.loads(CARDS.read_text())[digest]
    check(set(keys) == {"1", "2", "3", "4", "5", "1n", "1o", "1+", "4+"}, "Missing reference")
    return dict(keys, black=solid_black())


def paired(watch, plain):
    check(len(watch) == len(plain) and watch and
          all(a["action"] == b["action"] and a["frames"] is not None and b["frames"] is None
              for a, b in zip(watch, plain)), "Check the matched control")
    return {pane: [i for i, (a, b) in enumerate(zip(watch, plain)) if a[pane] != b[pane]]
            for pane in ("editor", "output")}


def audit(source, target):
    console = controls(source)
    keys = reference(source)
    target = local(target)
    records, variations, totals, controls_seen = {}, {}, {}, {}
    for observe, backend, size, route in conditions():
        folder = place(target, observe, backend, size, route)
        name = str(folder.relative_to(target))
        plan, _ = program(console, route, size)
        log = read_frames(folder, plan, size, backend, observe)
        check(log[0]["qt"] == "6.12.1", "Check Qt version")
        report = differences(plan, log, keys)
        if not observe:
            check(report["unobserved"] == list(range(len(log))), "Unexpected frame observation")
            match = paired(controls_seen.pop((backend, size[0], route)), log)
            if any(match.values()):
                variations[name] = match
        else:
            controls_seen[backend, size[0], route] = log
        total = totals.setdefault(name.rsplit("/", 1)[0], Counter())
        total["runs"] += 1
        for field, value in report.items():
            total[field] += value if isinstance(value, int) else len(value)
            if isinstance(value, list) and value and (observe or field != "unobserved"):
                records.setdefault(name, {})[field] = value
        total["black"] += sum(row["output"] == keys["black"] for row in log)
    check(not controls_seen, "Missing control")
    return dict(totals=totals, observations=records, variations=variations)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    results = audit(args.source, args.target)
    print(json.dumps(results, ensure_ascii=False))
    if results["observations"] or any(v["output"] for v in results["variations"].values()):
        raise SystemExit("Inspect audience differences or gaps in observation")


if __name__ == "__main__":
    main()
