"""Download the pinned Linux x86_64 host runtime below app/.local/android/."""

from concurrent.futures import ThreadPoolExecutor
import hashlib
from pathlib import Path
import platform
import re
import shutil
import tarfile
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile

from lab import ROOT, check

HERE = Path(__file__).parent
INSTALL = ROOT / ".local/android"
CENTRAL = "https://repo.maven.apache.org/maven2/"
GOOGLE = "https://dl.google.com/dl/android/maven2/"
JDK = ("https://corretto.aws/downloads/resources/21.0.13.1.2/"
       "amazon-corretto-21.0.13.1.2-linux-x64.tar.gz")
JDK_SHA256 = "2aaa2a9a43143b20ff0b28c8d0da27407b97dc40b160d9a2f60a26965815e948"


def artifacts():
    """Maven coordinates resolved from pom.xml, with no build plugin at run time."""
    files = {}
    for line in (HERE / "artifacts.txt").read_text().splitlines():
        digest, path = line.split()
        check(re.fullmatch("[a-f0-9]{64}", digest) and re.fullmatch(r"[A-Za-z0-9._/-]+", path)
              and all(x not in {"", ".", ".."} for x in path.split("/")), "Invalid lock entry")
        name = Path(path).name
        check(name.endswith((".jar", ".aar")) and name not in files, name)
        files[name] = (GOOGLE + path if path.startswith("androidx/") else CENTRAL + path, digest)
    check(files, "No dependencies")
    return files


def download(dest, url, digest):
    check(dest.resolve() == dest and dest.is_relative_to(INSTALL), "Invalid destination")
    with TemporaryDirectory(dir=dest.parent) as work:
        file = dest if dest.exists() else Path(work) / "artifact"
        if file != dest:
            with urlopen(url, timeout=120) as response, file.open("xb") as handle:
                shutil.copyfileobj(response, handle, 1024 * 1024)
        with file.open("rb") as handle:
            check(hashlib.file_digest(handle, "sha256").hexdigest() == digest,
                  f"Checksum mismatch for {dest.name}")
        if file != dest:
            file.rename(dest)


def dependency(entry):
    name, (url, digest) = entry
    dest = INSTALL / "deps" / name
    download(dest, url, digest)
    if dest.suffix == ".aar":
        # These two test archives need only their classes in this resource-free app.
        target = dest.with_suffix(".jar")
        check(target.resolve() == target, "Unexpected link")
        with ZipFile(dest) as archive, TemporaryDirectory(dir=dest.parent) as work:
            temp = Path(work) / "classes.jar"
            temp.write_bytes(archive.read("classes.jar"))
            temp.replace(target)


def jdk():
    archive = INSTALL / "jdk.tar.gz"
    download(archive, JDK, JDK_SHA256)
    target = INSTALL / "jdk"
    check(target.resolve() == target, "Unexpected link")
    if not target.exists():
        with TemporaryDirectory(dir=INSTALL) as work, tarfile.open(archive) as tar:
            tar.extractall(work, filter="data")
            top, = Path(work).iterdir()
            check((top / "bin/javac").is_file(), "Missing compiler")
            top.rename(target)
    check((target / "bin/java").is_file(), "Incomplete installation")


def main():
    check(Path.cwd() == ROOT and platform.system() == "Linux"
          and platform.machine() == "x86_64", "Use app/ on Linux x86_64")
    deps = INSTALL / "deps"
    check(deps.resolve() == deps, "Expected a local dependency directory")
    deps.mkdir(parents=True, exist_ok=True)
    files = artifacts()
    with ThreadPoolExecutor(max_workers=4) as pool:
        jdk_task = pool.submit(jdk)
        list(pool.map(dependency, files.items()))
        jdk_task.result()
    print(f"Verified Corretto archive and {len(files)} Maven artifacts for Android host tests")


if __name__ == "__main__":
    main()
