"""Download only the pinned licence and ten reviewed files for a local Canvas trial."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

from lab import ROOT, check

REVISION = "89c48b94598f3464e23453e27192bae1fdf66e84"
CACHE = ROOT / ".local/cutfold" / REVISION


def local(path):
    check(path.is_relative_to(CACHE) and path.resolve() == path, f"Unresolved path: {path}")
    return path


def fetch(item):
    name, digest = item
    check(re.fullmatch(r"LICENSE|js/[a-z]+\.(js|css|html)", name) and re.fullmatch(r"[a-f0-9]{64}", digest),
          "Invalid source pin")
    target = local(CACHE / name)
    if not target.exists():
        with TemporaryDirectory(dir=CACHE) as temp:
            source = local(Path(temp)/'input')
            url = f"https://raw.githubusercontent.com/msokolov/cutfold/{REVISION}/{name}"
            subprocess.run(["curl", "-q", "-fsS", "--proto", "=https", "--max-filesize", "65536",
                            "--retry", "2", "--max-time", "40", url, "-o", source], check=True)
            check(sha256(source.read_bytes()).hexdigest() == digest, f"Upstream mismatch: {name}")
            target.parent.mkdir(parents=True, exist_ok=True)
            try:
                os.link(source, local(target))
            except FileExistsError:
                pass
    check(sha256(local(target).read_bytes()).hexdigest() == digest, f"Cache mismatch: {name}")
    return name


def setup():
    check(Path.cwd() == ROOT, "Run from app/")
    local(CACHE).mkdir(exist_ok=True, parents=True)
    pins = json.loads(Path(__file__).with_name("sources.json").read_text())
    check("LICENSE" in pins and len(pins) == 11, "Expected ten application files and their licence")
    with ThreadPoolExecutor(max_workers=4) as workers:
        for name in workers.map(fetch, pins.items()):
            print("Verified", name)


if __name__ == '__main__':
    setup()
