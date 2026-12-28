"""Copy completed local responses once. Compare full text before using any notes.

Run take only after the reviewers have explicitly finished. Neither the presence
of a file nor its modification time tells us that a reviewer is done.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def local(name):
    if not isinstance(name, str):
        raise ValueError('expected a relative file name')
    path = ROOT / name
    if (Path(name).is_absolute()
            or Path(name).as_posix() != name or not name.startswith("work/")
            or ".." in Path(name).parts or path.resolve() != path or path.is_symlink()):
        raise ValueError(f"expected a direct path under web/work: {name}")
    return path


def collect(names):
    rows = {}
    for name in names:
        if name in rows:
            raise ValueError("repeated file: " + name)
        p = local(name)
        if not p.is_file():
            raise ValueError("missing file: " + name)
        body = p.read_bytes().decode("utf-8")
        if not body.strip() or "\0" in body:
            raise ValueError("empty response or not text: " + name)
        rows[name] = body
    if not rows:
        raise ValueError("no completed responses")
    return json.dumps(rows, ensure_ascii=False, sort_keys=True, indent=2).encode() + b"\n"


def check(copy, names):
    """Require the expected list again, so that omission also fails."""
    p = local(copy)
    if not p.is_file():
        raise ValueError("missing local copy")
    saved = p.read_bytes()
    if collect(names) != saved:
        raise ValueError("response list or content changed, review the original and the copy")
    return sha256(saved).hexdigest()


def take(copy, names):
    target = local(copy)
    names = tuple(names)
    data = collect(names)
    with target.open("xb") as out:
        out.write(data)
    return check(copy, names)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("take", "check"))
    parser.add_argument("copy", help="new, private JSON file in an existing work/ folder")
    parser.add_argument("responses", nargs="+", help="explicitly finished UTF-8 text files")
    args = parser.parse_args()
    if Path.cwd() != ROOT:
        parser.error("run from web/")
    command = take if args.action == "take" else check
    print(len(args.responses), command(args.copy, args.responses))
