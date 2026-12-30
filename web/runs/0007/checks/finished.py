"""Take only after a reviewer reports completion. Never scan for unannounced work."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

from ledger import HEADER, RUN, ROOT, jobs, entry, parse
from research import confirmed
from research.show import answers as visual


def read(base, child):
    return confirmed.local(base + "/" + child).read_bytes()


def pictures(events, kind):
    stages = {"s": 2, "u": 5}[kind]
    images, answers = [], []
    rows = [json.loads(line) for line in events.splitlines()]
    if not rows or rows[-1] != {"complete": True}:
        raise ValueError("unfinished")
    current = None
    for event in rows[:-1]:
        stage = len(answers)
        if "name" in event:
            current = event["name"]
            if (current != f"{len(images)+1:03}.png" or stage >= stages
                    or event["stage"] != (stage if images else -1)
                    or (images and stage == 0 and kind == "u")):
                raise ValueError("misplaced or missing screen")
            images.append(current)
        elif "answer" in event:
            if (not current or event["stage"] != stage or event["screen"] != current
                    or not isinstance(event["answer"], str) or not event["answer"].strip()):
                raise ValueError("response does not match last view")
            if ("filesShown" in event) != (kind == "u" and stage in (3, 4)):
                raise ValueError("wrong receipt stage")
            answers.append(event["answer"])
        elif not set(event).intersection(("file", "dialog", "attempt", "withheld")):
            raise ValueError("unknown record")
    if len(answers) != stages:
        raise ValueError("missing stages")
    return images, answers


def packet(base, key):
    if Path.cwd() != ROOT or not re.fullmatch(r"work/seven/packets-[\w-]+", base):
        raise ValueError("use local W7 folder from web/")
    if key not in jobs() or key.startswith("t"):
        raise ValueError("one solo, handoff or visual code")
    return base + "/" + key


def inspect(base, key, take=False):
    folder = packet(base, key)
    snap = base + "/record-" + key + ".json"
    if key.startswith("v"):
        origin = folder + "/answers.jsonl"
    else:
        paths = sorted(confirmed.local(folder).glob("visit-*/events.jsonl"))
        if len(paths) != 1:
            raise ValueError("check original visit")
        origin = str(paths[0].relative_to(ROOT))
    if take:
        confirmed.take(snap, [origin])
    confirmed.check(snap, [origin])
    answer = json.loads(confirmed.local(snap).read_text())[origin]
    checks = json.loads(read(base, "views.json"))[key]
    if key.startswith("v"):
        if sha256(read(folder, "show.json")).hexdigest() != checks["plan"]:
            raise ValueError("visual prompt changed")
        replies = visual(folder, answer)
        job = jobs()[key]
        for i, panel in enumerate(json.loads(read(folder, "show.json"))):
            stage = job["first"] if i < 3 else ("first" if job["first"] == "commit" else "commit")
            expected = {f"frame-{1+i//3}.png": checks[stage]["photo"]}
            if panel["files"] != expected:
                raise ValueError("different panel")
        if len(replies) != 6:
            raise ValueError("need two triplets")
        return dict(origin=origin, answers=replies)
    files, replies = pictures(answer, key[0])
    if sha256(read(folder, "plan.json")).hexdigest() != checks["plan"]:
        raise ValueError("wrong prompt")
    task = jobs()[key]
    source = RUN / "pair" / task["side"] / "out" / task["pair"]
    for name in ("index.html", "main.js", "style.css"):
        if (source / name).read_bytes() != read(folder, "site/" + name):
            raise ValueError("site changed")
    directory = str(Path(origin).parent)
    stamp = {k: sha256(read(directory, k)).hexdigest() for k in files}
    result = dict(origin=origin, answers=replies, same_start=stamp["001.png"] == checks["start"])
    evidence = confirmed.local(base + "/pictures-" + key + ".json")
    if take:
        with evidence.open("x") as f:
            json.dump(stamp, f, sort_keys=True)
    if json.loads(evidence.read_text()) != stamp:
        raise ValueError("frames changed after completion")
    return result


def collect(base, grades):
    if set(grades) != set(jobs()):
        raise ValueError("need every grade and evidence note")
    lines = [HEADER]
    for key in jobs():
        raw = [] if key.startswith("t") else inspect(base, key)["answers"]
        code, note = grades[key]
        lines.append(entry(key, code, note, raw))
    body = "\n".join(lines) + "\n"
    parse(body)
    return body


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("base")
    parser.add_argument("action", choices=("take", "check", "collect"))
    parser.add_argument("keys", nargs="+")
    opt = parser.parse_args()
    if opt.action == "collect":
        path, = opt.keys
        body = collect(opt.base, json.loads(confirmed.local(path).read_text()))
        with confirmed.local(opt.base + "/observations.tsv").open("x") as f:
            f.write(body)
    else:
        for key in opt.keys:
            print(json.dumps({"key": key, **inspect(opt.base, key, opt.action == "take")}, ensure_ascii=False))
