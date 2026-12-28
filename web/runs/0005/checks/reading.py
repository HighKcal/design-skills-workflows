"""Check evidence in the operator's local workspace. Never write or rewrite reader material."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

from assign import assignments, panels, read, run, sha256
from ledger import CHOICES, parse

base = run.parents[1] / "work/0005/read"


def receipt_id(job):
    [name] = [k for k,r in assignments().items() if k[0] == 'n' and all(
        job[ident] == r[ident] for ident in ("pair","side","role"))]
    return name


def info(task, number):
    return " ".join([number,task["pair"],task["width"],task.get("side",task.get("order")),
                     task.get("role",task.get("panel"))])


def linked(events, receive):
    """Does the file evidence follow a logged attempt in the right stage?"""
    step, sequence = 0, 0
    pending = []
    previous = None
    for e in events[1:-1]:
        if e.get("attempt"):
            if step != receive or e["stage"] != receive:
                return False
            previous = e["attempt"]
            pending.append((previous,e["action"]))
        elif e.get("file") and e.get("visible"):
            if step != receive or e["stage"] != receive or previous is None or e["after"] != previous:
                return False
        elif "name" in e:
            expected = []
            for action,route in zip(e["actions"],e["route"],strict=True):
                sequence += 1
                if not route or route.split()[:1] != [action]:
                    return False
                if step == receive and (action == "c" or route in ("key Enter","key Space")):
                    expected.append((sequence,action))
            if pending != expected:
                return False
            pending = []
        elif "answer" in e:
            if pending:
                return False
            step += 1
            previous = None
    return not pending


def check_visit(events, plan, expected):
    stages = plan['stages']
    assert events[-1] == {"complete":True} and events[0]["actions"] == ["open"]
    assert events[0]["stage"] == -1
    assert stages[0]["mode"] == "look"
    receipt, = [i for i,s in enumerate(stages) if s["mode"]=="receive"]
    frames, acts, shots, answers, files, attempts = [], [], [], [], [], []
    for e in events[:-1]:
        if "name" in e:
            assert e["stage"] == (len(answers) if frames else -1)
            if frames:
                assert stages[e["stage"]]["mode"] in ("use","receive")
                assert len(e["actions"]) == len(e["route"])
                acts.extend(e["route"])
            frames.append(e["name"])
            assert frames[-1] == f"{len(frames):03}.png"
        elif "answer" in e:
            index = len(answers)
            assert index == e["stage"] and e["answer"].strip()
            assert e["screen"] == (frames[0] if stages[index]["mode"]=="first" else frames[-1])
            if index == receipt:
                assert e["filesShown"] == sum(1 for f in files if f.get('visible'))
            answers.append(e["answer"])
            shots.append(e["screen"])
        elif e.get("file"):
            files.append(e)
        elif e.get("attempt"):
            assert e["stage"]==receipt and e["attempt"]>0
            attempts.append(e["attempt"])
        else:
            assert e.get("dialog"),e
    assert len(answers)==len(stages)
    received = [f for f in files if f["stage"]==receipt and f.get("visible") and f["after"] in attempts]
    equal = [f for f in received if f.get("sha256")==sha256(expected).hexdigest() and f.get("bytes")==len(expected)]
    reason = ("same" if len(files)==len(equal)==1 else
              "multiple" if len(files)>1 else "different" if received else "unseen" if files else "missing")
    ok = linked(events,receipt)
    if not ok and reason == "same":
        reason = "unlinked"
    return dict(frames=frames, answers=answers, files=files, match=reason, linked=ok, screens=shots,
                inputs=len(acts), replayable=all(isinstance(x,str) for x in acts))


def inspect(number,task):
    d = base / number
    if number[0] != "u":
        answer = read(d/"answer.md").decode().strip()
        assert answer
        record = {"answers":[answer]}
        if number[0]=="v":
            *why, choice = answer.splitlines()
            assert choice.strip() in CHOICES and "".join(why).strip(),number
            record["choice"]=choice.strip()
        return record
    [v] = list(d.glob("visit-*"))
    raw = read(v/"events.jsonl")
    events = [json.loads(line) for line in raw.splitlines()]
    plan = json.loads(read(d/"plan.json"))
    expected = receipt_id(task)
    record = check_visit(events, plan, read(base/expected/"note.txt"))
    record.update(visit=v.name, reference=expected, digest=sha256(raw).hexdigest())
    assert {p.name for p in v.iterdir()} == {"events.jsonl", *record["frames"]}
    width = int(task["width"])
    for name in record["frames"]:
        image = read(v/name)
        assert image[:8]==b"\x89PNG\r\n\x1a\n"
        assert [int.from_bytes(image[j:j+4],"big") for j in (16,20)] == [width,844 if width==390 else 900]
    index = 0 if task["role"]=="flow" else 1
    initial = panels[str(width)]["appeal" if index==0 else "craft"][index]
    first = run / "pair" / task["side"] / "views" / task["pair"] / (initial+".png")
    record["opening"] = first.name if read(first) != read(v/record["frames"][0]) else None
    return record


def compare_votes(decisions, observed):
    needed = {key for key in assignments() if key.startswith("v")}
    assert set(observed) == needed, "need every independent visual read"
    for key in sorted(needed):
        assert decisions[key]==observed[key], ("check vote",key,observed[key],decisions[key])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("tasks",nargs="*")
    p.add_argument("--brief",action="store_true")
    p.add_argument("--compare",action="store_true",help="check each ordinal vote against the table")
    args = p.parse_args()
    jobs = assignments()
    selected = args.tasks or sorted(jobs)
    total = Counter()
    observed = {}
    for number in selected:
        task = jobs[number]
        r = inspect(number,task)
        total[number[0]] += 1
        print(info(task,number),end=' ')
        if number[0]=="u":
            print(r['visit'],len(r["frames"]),r["inputs"],r["reference"],r["match"],
                  r["opening"] or "same",r["replayable"],','.join(x.split('.')[0] for x in r["screens"]))
            total.update(dict(images=len(r["frames"]),inputs=r["inputs"],files=len(r["files"]),
                              opening_diff=int(bool(r["opening"])),same_receipt=int(r["match"]=="same")))
        else:
            print(r.get("choice",""))
            if number.startswith("v"):
                observed[number] = r["choice"]
        total["answers"]+=len(r["answers"])
        if not args.brief:
            for k,text in enumerate(r["answers"],1):
                print(k,text)
    if args.compare:
        compare_votes(parse(read(run/"review.md").decode()),observed)
        print("64 original choices agree")
    print(dict(total))


if __name__ == '__main__':
    main()
