"""Fetch a frozen MIT reference and compile it for an isolated touchscreen probe."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

from lab import ROOT, check

HERE = Path(__file__).resolve().parent
WORK = ROOT / ".local" / "ponghub"


def under_work(path):
    check(path.is_relative_to(WORK) and path == path.resolve(), f"Use a local path: {path}")
    return path


def setup():
    check(Path.cwd() == ROOT, "Run from app/")
    under_work(WORK).mkdir(exist_ok=True, parents=True)
    frozen = json.loads((HERE / 'sources.json').read_text())
    base = "https://raw.githubusercontent.com/JAZSI/PongHub/" + frozen['commit'] + "/"
    with TemporaryDirectory(dir=WORK, prefix="download-") as temp:
        for relative, digest in frozen['files'].items():
            dest = under_work(WORK / 'reference' / relative)
            if dest.is_file() and hashlib.sha256(dest.read_bytes()).hexdigest() == digest:
                continue
            partial = Path(temp, "part")
            subprocess.run(["curl", "-q", "-fsS", "--retry", "3", "--max-time", "40",
                            base + relative, "-o", partial], check=True)
            check(hashlib.sha256(partial.read_bytes()).hexdigest() == digest, f"Source mismatch: {relative}")
            dest.parent.mkdir(exist_ok=True, parents=True)
            partial.replace(dest)
    for name in ["package.json", "package-lock.json"]:
        shutil.copyfile(HERE / name, under_work(WORK / name))
    under_work(WORK / "node_modules")
    subprocess.run(["npm", "--prefix", WORK, "ci", "--ignore-scripts", "--workspaces=false"], check=True)
    for ext in ("js", "css"):
        under_work(WORK / f"scoreboard.{ext}")
    subprocess.run(["node", WORK / "node_modules/esbuild-wasm/bin/esbuild",
                    WORK / "reference/src/main.tsx", "--bundle", "--jsx=automatic",
                    f"--outfile={WORK / 'scoreboard.js'}"], check=True)


if __name__ == "__main__":
    setup()
