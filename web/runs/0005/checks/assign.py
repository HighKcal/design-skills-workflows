"""Stage one local task per fresh reader. No answers, side names or maker data are copied."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory

run = Path(__file__).resolve().parents[1]
bench = run / "frozen/bench"
sys.path.insert(0, str(bench))
from schedule import assignments, verify
from rule import PAIRS, SIDES, JOBS, WIDTHS

ask = json.loads((bench / "questions.json").read_text())
prompts = [line[2:] for line in (bench / "panels.md").read_text().splitlines() if line.startswith("> ")]
assert len(prompts) == 2
instructions = """먼저 제시된 안을 first, 다음 안을 second로 부릅니다.
관찰한 근거를 먼저 쓰고 마지막 줄에는 다음 중 한 단어로 판단을 남겨 주세요.
first 먼저 본 안
second 나중에 본 안
tie 둘 다 충분하고 우열이 작음
weak 둘 다 실제 사용에 미흡
unknown 근거가 불충분해 판단하기 어려움
"""
files = ("index.html", "style.css", "main.js")
panels = {
    "390": {"appeal": ["02-390"], "craft": ["05-390-flow", "06-390-handoff", "07-390-end"]},
    "1440": {"appeal": ["01-1440"], "craft": ["08-1440-flow", "09-1440-handoff", "10-1440-end"]}
}
expected = {
    "x": {"flow": ["물수제비", 70], "handoff": ["여울", 70]},
    "y": {"flow": ["F18", "right"], "handoff": ["F27", "left"]}
}


def read(file):
    assert file == file.resolve() and file.is_file()
    return file.read_bytes()


def site(source):
    assert sorted(p.name for p in source.iterdir()) == sorted(files)
    return {k: read(source / k) for k in files}


def views(source, pair, width, axis):
    rows = {}
    for i, name in enumerate(panels[width][axis], 1):
        png = read(source / pair / (name + ".png"))
        assert png[:8] == b"\x89PNG\r\n\x1a\n"
        assert [int.from_bytes(png[j:j+4]) for j in (16, 20)] == [int(width), 844 if width == "390" else 900]
        rows[f"{i}.png"] = png
    return rows


def packet(key, row, sources, records):
    pair, width = row["pair"], row["width"]
    assert pair in PAIRS and width in WIDTHS
    topic = pair[0]
    question = ask[topic]
    if key.startswith("v"):
        axis = row["panel"]
        prompt = (prompts[0] if axis == "appeal" else question["purpose"] + "\n\n" + prompts[1])
        result = {"question.txt": (prompt + "\n\n" + instructions).encode()}
        assert sorted(row["order"]) == sorted(SIDES)
        for pos, side in zip(("first", "second"), row["order"], strict=True):
            for name, image in views(sources[side]["views"], pair, width, axis).items():
                result[pos + "-" + name] = image
        return result
    side, role = row["side"], row["role"]
    assert role in JOBS
    code = site(sources[side]["out"] / pair)
    identity = sha256(code["index.html"]).hexdigest()
    data = records[identity]
    assert data["id"] == identity
    if key.startswith("n"):
        assert width == ("390" if topic == "x" else "1440")
        file = data["notes"][role]
        assert file["key"] == expected[topic][role] and file["width"] == int(width)
        return {"note.txt": file["bytes"], "question.txt": (question["note"] + "\n").encode()}
    assert key.startswith("u")
    name = panels[width]["appeal"][0] if role == "flow" else panels[width]["craft"][1]
    [intro] = [entry for entry in data["history"] if entry["name"] == name]
    if role == "handoff":
        assert intro["key"] == expected[topic]["handoff"]
    else:
        assert intro["steps"] == []
    stages = [dict(mode=mode, question=text) for mode, text in question[role]]
    plan = dict(width=int(width), start=intro["steps"], stages=stages)
    return {"plan.json": (json.dumps(plan, ensure_ascii=False) + "\n").encode(),
            **{"site/" + k: body for k, body in code.items()}}


def load_records(pictures, notes):
    records = {}
    for path in pictures.glob("*.json"):
        assert re.fullmatch(r"[a-f0-9]{64}", path.stem)
        record = json.loads(read(path))
        assert record["id"] == path.stem
        assert len({r["name"] for r in record["history"]}) == 10
        note = json.loads(read(notes / path.name))
        assert note["id"] == path.stem
        record["notes"] = note["notes"]
        for role in JOBS:
            entry = record["notes"][role]
            body = read(notes / f"{path.stem}-{role}.txt")
            assert sha256(body).hexdigest() == entry["sha256"]
            entry["bytes"] = body
        records[path.stem] = record
    assert len(records) == 8
    return records


def check_scene(source, pair, code, data):
    """Bind the physical press, current screen and source files before routing."""
    identity = sha256(code["index.html"]).hexdigest()
    assert data["id"] == identity
    assert data["files"] == {k: sha256(body).hexdigest() for k, body in code.items()}
    folder = source["views"] / pair
    actual = sorted(p.name for p in folder.iterdir())
    assert actual == sorted(item["name"] + ".png" for item in data["history"])
    initial = [row for row in data["history"] if row["name"][:2] in ("01","02","03","04")]
    assert initial and all(row["key"] == initial[0]["key"] and not row["steps"] and row["y"] == 0
                           for row in initial), "inconsistent initial views"
    for row in data["history"]:
        parts = [identity, row["name"], row["key"], row["steps"], row["y"], row["png"]]
        raw = json.dumps(parts, ensure_ascii=False, separators=(",",":")).encode()
        assert sha256(raw).hexdigest() == row["stamp"], "different recorded input path"
        assert sha256(read(folder / (row["name"] + ".png"))).hexdigest() == row["png"], "scene mismatch"
        scene = row["name"].split("-")[-1]
        if scene in ("flow", "handoff", "end"):
            role = "flow" if scene == "flow" else "handoff"
            assert row["key"] == data["notes"][role]["key"] == expected[pair[0]][role], "unexpected scene selection"
            if role == "flow":
                assert row["y"] == 0, "flow must start at the top"


def files_at(dest, key, contents):
    assert dest == dest.resolve()
    names = {p.name for p in dest.iterdir()}
    if key.startswith("u"):
        for name in names - {"plan.json", "site"}:
            assert re.fullmatch(r"visit-[A-Za-z0-9_-]+", name), "unexpected visit data"
            assert (dest/name).is_dir() and not (dest/name).is_symlink()
        assert set(f.name for f in (dest/"site").iterdir()) == set(files)
    else:
        assert names - {"answer.md"} == set(contents), "unexpected reading material"
        if "answer.md" in names:
            assert (dest/"answer.md").is_file() and not (dest/"answer.md").is_symlink()


def pack(dest, sources, records, verify_only):
    verify()
    for source in sources.values():
        for pair in PAIRS:
            code = site(source["out"] / pair)
            check_scene(source, pair, code, records[sha256(code["index.html"]).hexdigest()])
    if not verify_only:
        dest.mkdir()
    counts = Counter()
    for key, row in sorted(assignments().items()):
        contents = packet(key, row, sources, records)
        d = dest / key
        if not verify_only:
            d.mkdir()
        for name, body in contents.items():
            path = d / name
            if not verify_only:
                path.parent.mkdir(exist_ok=True)
                with path.open("xb") as output:
                    output.write(body)
            assert read(path) == body
        files_at(d, key, contents)
        counts[key[0]] += 1
    assert counts == {"v": 64, "u": 64, "n": 16}
    assert set(p.name for p in dest.iterdir()) == set(assignments())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pictures")
    parser.add_argument("notes")
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    here = Path.cwd()
    assert here == run.parents[1]
    base = here / "work/0005"
    assert base.resolve() == base
    for value in (args.pictures, args.notes):
        assert re.fullmatch(r"work/0005/[\w-]+", value)
        assert Path(value).resolve().parent == base
    records = load_records(here / args.pictures, here / args.notes)
    sources = {s: {part: run / "pair" / s / part for part in ("out", "views")} for s in SIDES}
    dest = base / "read"
    if args.verify:
        pack(dest, sources, records, True)
    else:
        with TemporaryDirectory(dir=base) as temp:
            path = Path(temp) / "read"
            pack(path, sources, records, False)
            assert not dest.exists() and not dest.is_symlink()
            path.rename(dest)
    print("144 assignments checked against the paired originals")
