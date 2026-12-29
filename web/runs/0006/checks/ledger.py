"""Validate one anonymous row per visit, view, note and technical assessment."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

RUN = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RUN / "frozen/bench"))
from schedule import assignments, PAIRS, SIDES
from rule import assess, CHECKS, EVIDENCE, LABELS, panel, PANELS, uses, validate

VALUES = {"Y": True, "N": False, "?": None}
COLUMNS = "id\tassignment\tjudgment\tevidence\tanswers"
CHOICE = re.compile(r"^(" + "|".join(LABELS) + r")(?:[\s.,·—-]|$)")


def layout():
    rows = assignments()
    for p in PAIRS:
        for s in SIDES:
            rows[f"t{p}{s}"] = dict(pair=p, side=s)
    return dict(sorted(rows.items()))


def describe(row):
    return " ".join(row[k] for k in ("pair", "width", "case", "panel", "turn", "side", "order") if k in row)


def classify(key, code, answers):
    tag = key[0]
    count = dict(u=3, v=2, n=1, t=0)[tag]
    if not isinstance(answers, list) or len(answers) != count:
        raise ValueError("wrong number of answers " + key)
    if any(a is not None and (not isinstance(a, str) or not a.strip()) for a in answers):
        raise ValueError("expected nonempty answers " + key)
    if tag == "v":
        if code not in EVIDENCE or (None in answers and code != "unknown"):
            raise ValueError("wrong grade " + key)
        pick = CHOICE.match((answers[1] or "").strip())
        return [pick[1] if pick else "보류", code]
    expected = dict(u=2, n=1, t=len(CHECKS))[tag]
    if len(code) != expected or set(code) - VALUES.keys():
        raise ValueError("wrong decision " + key)
    if tag == "u" and answers[0] is None and code != "??":
        raise ValueError("missing first exposure " + key)
    if tag != "t" and any(a is None and c != "?" for a, c in zip(answers[-expected:], code, strict=True)):
        raise ValueError("missing response " + key)
    result = [VALUES[c] for c in code]
    if tag == "t":
        return dict(zip(CHECKS, result, strict=True))
    return result if tag == "u" else result[0]


def line(key, code, evidence, answers):
    classify(key, code, answers)
    if not evidence.strip() or any(c in evidence for c in "\t\n\r"):
        raise ValueError("one line of evidence " + key)
    return "\t".join((key, describe(layout()[key]), code, evidence.strip(),
                      json.dumps(answers, ensure_ascii=False)))


def read_table(content):
    header, *rows = content.removesuffix("\n").split("\n")
    keys = layout()
    if header != COLUMNS or len(rows) != len(keys):
        raise ValueError("check header or row count")
    records, checks = {}, {}
    for key, raw in zip(keys, rows, strict=True):
        ident, group, code, why, texts = raw.split("\t")
        if key != ident or group != describe(keys[key]) or not why.strip():
            raise ValueError("assignment or evidence mismatch " + key)
        value = classify(key, code, json.loads(texts))
        if key.startswith("t"):
            checks.setdefault(key[1:3], {})[key[-1]] = value
        else:
            records[key] = value
    validate(records, checks)
    return records, checks


def verify_bytes(table, markdown):
    signature = sha256(table).hexdigest()
    if markdown.splitlines().count(f"관찰표 SHA-256 `{signature}`") != 1:
        raise ValueError("check observations.tsv against review.md")
    return signature


def main(revealed=False):
    table = (RUN / "observations.tsv").read_bytes()
    doc = (RUN / "review.md").read_bytes()
    print("120 rows", verify_bytes(table, doc.decode()))
    records, checks = read_table(table.decode())
    for scene in PANELS:
        print(scene, json.dumps(panel(records, scene), ensure_ascii=False))
    for side in SIDES:
        print(side, uses(records, side))
    if revealed:
        state = json.loads((RUN / "state.json").read_text())
        if state["stage"] not in ("closed", "revealed") or state.get("review") != sha256(doc).hexdigest():
            raise ValueError("need original sealed review, after reveal")
        side = SIDES[state["order"].index("after")]
        print(side, json.dumps(assess(records, checks, side), ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--revealed", action="store_true")
    main(parser.parse_args().revealed)
