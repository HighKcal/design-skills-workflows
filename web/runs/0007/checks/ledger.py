"""Validate the public W7 evidence table and compute both conditional decisions."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

RUN = Path(__file__).resolve().parents[1]
ROOT = RUN.parents[1]
sys.path[:0] = [str(RUN / 'frozen/bench'), str(ROOT)]
from schedule import assignments, SIDES, PAIRS, PANELS
from rule import VOTES, PROMPTS, GOALS, NEEDS, decide, validate

LABELS = {"Y": True, "N": False, "?": None}
HEADER = "id\tassignment\tjudgment\tevidence\tanswers"
WORD = re.compile(r"(" + "|".join(VOTES) + r")[.!。]?")


def jobs():
    tech = {"t" + pair + side: {"pair": pair, "side": side} for pair in PAIRS for side in SIDES}
    return dict(sorted({**assignments(), **tech}.items()))


def describe(row):
    return " ".join(str(row[k]) for k in ("pair", "width", "side", "first", "order", "observe", "options") if k in row)


def labels(code, fields):
    if len(code) != len(fields) or set(code) - set(LABELS):
        raise ValueError("expected Y / N / ? for " + str(fields))
    return {name: LABELS[c] for name, c in zip(fields, code, strict=True)}


def vote(word):
    match = WORD.fullmatch(word.strip()) if word is not None else None
    return match[1] if match else None


def classify(key, row, code, answers):
    kind = key[0]
    count = dict(u=5, s=2, v=6, t=0)[kind]
    if not isinstance(answers, list) or len(answers) != count:
        raise ValueError("wrong answer count for " + key)
    if any(a is not None and (not isinstance(a, str) or not a.strip() or "\n" in a) for a in answers):
        raise ValueError("expected single-line answers")
    if kind == "t":
        return labels(code, NEEDS)
    if kind == "u":
        if any(a is None and c != "?" for a, c in zip(answers[1:], code)):
            raise ValueError("judged absent answer")
        return labels(code, GOALS)
    if kind == "s":
        if any(a is None and c != "?" for a, c in zip(answers, code)):
            raise ValueError("judged absent answer")
        order = PROMPTS if row["first"] == PROMPTS[0] else PROMPTS[::-1]
        return labels(code, order)
    order = PANELS if row["first"] == PANELS[0] else PANELS[::-1]
    support = labels(code, order)
    result = {}
    for i, scene in enumerate(order):
        current = answers[i*3:i*3+3]
        choice = vote(current[1])
        if (None in current or not choice) and support[scene] is not None:
            raise ValueError("need observation, one-word vote and explanation")
        result[scene] = {"word": choice, "supported": support[scene]}
    return result


def entry(key, code, note, answers):
    row = jobs()[key]
    classify(key, row, code, answers)
    if not note.strip() or any(c in note for c in "\r\n\t"):
        raise ValueError("give a separate, one-line evidence note")
    return "\t".join([key, describe(row), code, note, json.dumps(answers, ensure_ascii=False)])


def parse(body):
    head, *lines = body.splitlines()
    if head != HEADER:
        raise ValueError("header")
    full = jobs()
    if [line.split("\t")[0] for line in lines] != list(full):
        raise ValueError("need all 88 distinct rows in order")
    data = {"jobs": {}, "sites": {}}
    for line in lines:
        key, assignment, code, note, raw = line.split("\t")
        answers = json.loads(raw)
        if entry(key, code, note, answers) != line:
            raise ValueError("inconsistent assignment or row formatting " + key)
        r = classify(key, full[key], code, answers)
        if key[0] == "t":
            data["sites"][key[1:]] = r
        else:
            data["jobs"][key] = r
    validate(data)
    return data


def outcomes(body):
    data = parse(body)
    return {side: decide(data, side) for side in SIDES}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("table", nargs="?", type=Path, default=RUN / "observations.tsv")
    args = parser.parse_args()
    raw = args.table.read_bytes()
    result = outcomes(raw.decode("utf8"))
    print(sha256(raw).hexdigest())
    print(json.dumps(result, ensure_ascii=False, indent=2))
