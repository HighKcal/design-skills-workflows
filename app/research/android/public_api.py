"""Compile a reviewed Android View app against just the public Android 15 stubs."""

import argparse
from base64 import b64decode
from contextlib import contextmanager
from hashlib import sha256
from pathlib import Path
from subprocess import PIPE, STDOUT, run
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile

from lab import ROOT, check
from research.android.run import local
from research.android.setup import INSTALL


CACHE = ROOT / ".local/android-api"
SOURCE = "https://android.googlesource.com/platform/prebuilts/sdk/+/refs/tags/android-15.0.0_r1/35/public/"
PUBLIC = CACHE / "android.jar"
CORE = CACHE / "core-for-system-modules.jar"
PINS = {
    PUBLIC: (27100040, "ee568219aa3754977207a8fd849fdbf3a299658dd26dd0907d39ca830587f8aa"),
    CORE: (1458484, "9208cb66ef635f9808f6f3aae0ee5d65a0154950683a75ece30b692b48575289"),
}
JAVAC = INSTALL / "jdk/bin/javac"
COMMON = ["-encoding", "UTF-8", "-proc:none", "-implicit:none", "-XDrawDiagnostics",
          "-Xlint:deprecation"]
BASE = ["-source", "17", "-target", "17", "--system", "none", "--patch-module",
        f"java.base={CORE}"]


def verify(path, pin):
    size, digest = pin
    check(local(path).is_file() and path.stat().st_size == size
          and sha256(path.read_bytes()).hexdigest() == digest, f"Invalid {path.name}")


def prepare(download=False):
    check(Path.cwd() == ROOT, "Run in app/")
    check(local(JAVAC).is_file(), "Run bash research/env.sh android-setup")
    local(CACHE).mkdir(parents=True, exist_ok=True)
    for path, pin in PINS.items():
        if not local(path).exists():
            check(download, "Run python3 -B -m research.android.public_api --setup")
            limit = 4 * ((pin[0] + 2) // 3)
            with TemporaryDirectory(dir=CACHE) as folder:
                fresh = Path(folder) / path.name
                with urlopen(SOURCE + path.name + "?format=TEXT", timeout=120) as src:
                    encoded = src.read(limit + 2).strip()
                    check(len(encoded) == limit, "Unexpected Gitiles response size")
                    fresh.write_bytes(b64decode(encoded, validate=True))
                verify(fresh, pin)
                fresh.rename(path)
        verify(path, pin)


def javac(work, *args):
    env = {"PATH": "/usr/bin:/bin", "LANG": "C.UTF-8"}
    for key in ("HOME", "TMPDIR", "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME",
                "XDG_RUNTIME_DIR", "XDG_STATE_HOME"):
        path = work / key.lower()
        path.mkdir(mode=0o700, exist_ok=True)
        env[key] = str(path)
    return run([JAVAC, "-J-XX:-UsePerfData", "-J-Duser.home=" + env["HOME"],
                "-J-Djava.io.tmpdir=" + env["TMPDIR"],
                "-J-XX:ErrorFile=" + env["TMPDIR"] + "/hs_err_pid%p.log",
                *COMMON, *args], env=env, stdout=PIPE, stderr=STDOUT, text=True, timeout=60)


@contextmanager
def android_classpath():
    """Generate the java.base descriptor once. Supply no host platform modules."""
    prepare()
    with TemporaryDirectory(dir=CACHE) as folder:
        work = Path(folder)
        empty, module = work / "empty", work / "module"
        empty.mkdir()
        module.mkdir()
        with ZipFile(CORE) as archive:
            packages = sorted({p.rsplit("/", 1)[0].replace("/", ".")
                               for p in archive.namelist() if p.endswith(".class")})
        check("java.lang" in packages and len(packages) == 85, "Unexpected Java base")
        descriptor = work / "module-info.java"
        descriptor.write_text("module java.base {\n" +
                              "".join(f"    exports {p};\n" for p in packages) + "}\n")
        result = javac(work, *BASE, "-cp", empty, "-d", module, descriptor)
        check(not result.returncode and (module / "module-info.class").is_file(), result.stdout)
        yield work, [*BASE, "--module-path", module, "-XDstringConcat=inline",
                     "-sourcepath", empty, "-cp", PUBLIC]


@contextmanager
def compiled_classes(work, flags, source):
    source = local(source)
    check(source.name == "MainActivity.java" and source.is_file(), "Expected MainActivity.java")
    with TemporaryDirectory(dir=work) as folder:
        dest = Path(folder)
        result = javac(work, *flags, "-d", dest, source)
        check(not result.returncode, result.stdout)
        classes = list(dest.rglob("*.class"))
        check(dest / "studio/app/MainActivity.class" in classes, "Missing studio.app.MainActivity")
        check(all(p.read_bytes()[:8] == bytes.fromhex("cafebabe0000003d") for p in classes),
              "Expected Java 17 class files")
        yield dest, sorted(classes), result.stdout.strip()


def compile_activity(work, flags, source):
    with compiled_classes(work, flags, source) as (_, classes, notes):
        return len(classes), notes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--setup", action="store_true", help="Fetch and verify missing stubs")
    parser.add_argument("source", type=Path, nargs="*")
    args = parser.parse_args()
    if args.setup:
        prepare(download=True)
        print("Verified Android 15 public API and Java base")
    elif not args.source:
        parser.error("Provide one or more MainActivity.java paths or --setup")
    if args.source:
        with android_classpath() as (work, flags):
            for source in args.source:
                count, notes = compile_activity(work, flags, source)
                print(f"API 35 • {source} • {count} Java 17 classes")
                if notes:
                    print(notes)


if __name__ == "__main__":
    try:
        main()
    except ValueError as error:
        raise SystemExit(str(error)) from None
