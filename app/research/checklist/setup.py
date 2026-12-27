"""Fetch only the source files and jars used by the Tasks.org 15.15 experiment."""
from concurrent.futures import ThreadPoolExecutor
import os
import re
import shutil
from tempfile import TemporaryDirectory
from urllib.request import urlopen

from lab import ROOT, check
from research.android.setup import CENTRAL
from research.compose.run import local
from research.compose.setup import verified

REVISION = "dd2ca6bedc3c8b74da7ff3836ba2902dcca786f9"
HERE = local(__file__).parent
CACHE = ROOT / ".local/tasks-15.15"


def manifest():
    entries = {}
    for line in local(HERE / "artifacts.txt").read_text().splitlines():
        sha, path = line.split()
        check(re.fullmatch(r"[a-f0-9]{64}", sha) and re.fullmatch(r"[a-zA-Z0-9._/-]+", path)
              and not set(path.split("/")) & {"", ".", ".."} and path not in entries,
              "Malformed input pin")
        entries[path] = sha
    check(len(entries) == 27, "Expected 24 source inputs and 3 jars")
    return entries


def fetch(item):
    path, sha = item
    target = local(CACHE / path)
    if target.exists():
        return verified(target, sha)
    base = CENTRAL if path.endswith(".jar") else f"https://raw.githubusercontent.com/tasks/tasks/{REVISION}/"
    with TemporaryDirectory(dir=CACHE) as work:
        candidate = local(work) / "download"
        with urlopen(base + path, timeout=60) as response, candidate.open("xb") as output:
            shutil.copyfileobj(response, output)
        verified(candidate, sha)
        target.parent.mkdir(exist_ok=True, parents=True)
        try:
            os.link(candidate, local(target))
        except FileExistsError:
            pass  # Another setup may have finished this file. Always verify.
    return verified(target, sha)


def files():
    check(CACHE.is_dir(), "First run python3 -B -m research.checklist.setup")
    return {k: verified(local(CACHE / k), v) for k, v in manifest().items()}


if __name__ == "__main__":
    local(CACHE).mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, manifest().items()))
    print(f"Tasks.org 15.15 • {len(files())} verified files")
