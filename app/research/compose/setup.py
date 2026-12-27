"""Pin and install the headless Linux desktop Compose compiler and runtime locally."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
from pathlib import Path
import platform
import re
import shutil
from tempfile import TemporaryDirectory
from urllib.request import urlopen

from lab import ROOT, check
from research.android import setup as host

HERE = Path(__file__).resolve().parent
INSTALL = ROOT / ".local/compose"
JDK = host.INSTALL / "jdk"


def artifacts():
    result = {}
    for line in (HERE / "artifacts.txt").read_text().splitlines():
        sha, relative = line.split()
        check(re.fullmatch(r"[0-9a-f]{64}", sha)
              and re.fullmatch(r"[A-Za-z0-9._/-]+[.]jar", relative)
              and not {"", ".", ".."}.intersection(relative.split("/")), "Invalid lock entry")
        base = host.GOOGLE if relative.startswith("androidx/") else host.CENTRAL
        name = Path(relative).name
        check(name not in result, "Duplicate artifact")
        result[name] = (base + relative, sha)
    check(result, "Expected a non-empty manifest")
    return result


def verified(path, expected):
    check(path.is_file() and path.resolve() == path, "Run Compose setup first")
    with path.open("rb") as fp:
        check(hashlib.file_digest(fp, "sha256").hexdigest() == expected,
              f"Checksum mismatch for {path.name}")
    return path


def dependency(entry):
    name, (url, sha) = entry
    target = INSTALL / "deps" / name
    check(target.resolve() == target and target.parent == INSTALL / "deps", "Unexpected install path")
    if target.exists():
        return verified(target, sha)
    with TemporaryDirectory(dir=target.parent) as folder:
        temp = Path(folder) / name
        with urlopen(url, timeout=120) as response, temp.open("xb") as output:
            shutil.copyfileobj(response, output)
        verified(temp, sha).rename(target)
    return target


def main():
    check(Path.cwd() == ROOT and platform.system() == "Linux"
          and platform.machine() == "x86_64", "Run in app/ on Linux x86_64")
    for folder in (host.INSTALL, INSTALL / "deps"):
        check(folder.resolve() == folder, "Unexpected link in installation path")
        folder.mkdir(parents=True, exist_ok=True)
    host.jdk()  # Use only the pinned compiler JDK, independent of Android framework downloads.
    with ThreadPoolExecutor(max_workers=4) as pool:
        files = list(pool.map(dependency, artifacts().items()))
    print(f"Compose desktop • verified Corretto archive and {len(files)} JARs")


if __name__ == "__main__":
    main()
