"""Install a pinned subset of the Flutter Linux test shell and Dart packages."""

from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import platform
import re
import stat
import subprocess
from tarfile import open as tar_open
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from lab import ROOT, check


HERE = Path(__file__).parent
INSTALL = ROOT / ".local/flutter"
DOWNLOADS = INSTALL / "downloads"
SDK = INSTALL / "sdk"
LOCK = json.loads((HERE / "artifacts.json").read_text())
SOURCES = LOCK["sources"]
FRAMEWORK = ("flutter", "flutter_localizations", "flutter_test")
FONT = "NotoSansKR%5Bwght%5D.ttf"
ZIP_CONTENT = {
    "dart-sdk-linux-x64.zip": ("dart-sdk/bin/dartaotruntime",
                               "dart-sdk/bin/snapshots/frontend_server_aot.dart.snapshot",
                               "dart-sdk/version", "dart-sdk/revision", "dart-sdk/LICENSE",
                               "LICENSE.dart_sdk_archive.md"),
    "artifacts.zip": ("icudtl.dat", "flutter_tester", "LICENSE.artifacts.md", "impellerc",
                      "shader_lib/flutter/runtime_effect.glsl"),
    "flutter_patched_sdk.zip": ("flutter_patched_sdk/platform_strong.dill",
                                "flutter_patched_sdk/vm_outline_strong.dill",
                                "LICENSE.flutter_patched_sdk.md"),
    "sky_engine.zip": ("sky_engine/pubspec.yaml", "sky_engine/LICENSE",
                       "sky_engine/AUTHORS", "LICENSE.zip_old_location.md"),
    "fonts.zip": ("MaterialIcons-Regular.otf", "MaterialIcons_LICENSE.txt"),
}


def local(path):
    p = Path(path).absolute()
    check(p.is_relative_to(ROOT) and p == p.resolve(), "Expected local app/ path")
    return p


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").digest()


def runtime_hash(root):
    result = hashlib.sha256()
    for p in sorted(root.rglob("*")):
        check(not p.is_symlink(), "Linked Flutter runtime entry")
        if p.is_file():
            result.update(p.relative_to(root).as_posix().encode() + b"\0")
            result.update(digest(p))
    return result.hexdigest()


def fetch(name, *, spec=None, downloads=DOWNLOADS):
    if spec is None:
        spec = SOURCES[name]
    check(re.fullmatch(r"[A-Za-z0-9._%+-]+", name) and name not in (".", ".."), name)
    check(spec["url"].startswith(("https://storage.googleapis.com/flutter_infra_release/",
          "https://raw.githubusercontent.com/google/fonts/", "https://pub.dev/api/archives/",
          "https://codeload.github.com/flutter/flutter/tar.gz/")), "Unknown artifact source")
    path = local(downloads / name)
    with TemporaryDirectory(dir=downloads) as folder:
        temp = path if path.exists() else Path(folder) / name
        if temp != path:
            subprocess.run(["curl", "-q", "-fsSL", "--proto", "=https", "--proto-redir", "=https",
                            "--retry", "2", "--max-time", "300", "--max-filesize", str(spec["size"]),
                            spec["url"], "-o", temp], check=True)
        check(temp.stat().st_size == spec["size"] and
              digest(temp).hex() == spec["sha256"], f"Bad artifact {name}")
        if temp != path:
            temp.rename(path)


def selected(name):
    return name.startswith("lib/") or name in ("pubspec.yaml", "LICENSE", "LICENSE.md", "AUTHORS")


def put(base, name, data):
    path = Path(name)
    check(not path.is_absolute() and not {".git", ".."}.intersection(path.parts), name)
    dest = base / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open("xb") as stream:
        stream.write(data)


def extract(base):
    # Copy only needed regular files. Do not unpack a workspace or a Git checkout.
    for archive, picks in ZIP_CONTENT.items():
        with ZipFile(DOWNLOADS / archive) as z:
            for info in z.infolist():
                name = info.filename
                if name in picks or (name.startswith("sky_engine/lib/") and
                                     archive == "sky_engine.zip" and not info.is_dir()):
                    check(not stat.S_ISLNK(info.external_attr >> 16), "Unexpected link")
                    put(base, name, z.read(info))
    for binary in ("dart-sdk/bin/dartaotruntime", "flutter_tester", "impellerc"):
        (base / binary).chmod(0o700)
    put(base, "NotoSansKR.ttf", (DOWNLOADS / FONT).read_bytes())
    put(base, "OFL.txt", (DOWNLOADS / "OFL.txt").read_bytes())
    prefix = "flutter-" + LOCK["flutter"] + "/"
    with tar_open(DOWNLOADS / "framework.tar.gz") as tar:
        for member in tar:
            if not member.isreg() or not member.name.startswith(prefix):
                continue
            name = member.name[len(prefix):]
            if name in ("LICENSE", "pubspec.lock", "bin/internal/engine.version",
                        "bin/internal/material_fonts.version"):
                put(base, name, tar.extractfile(member).read())
            elif name.startswith(tuple(f"packages/{p}/" for p in FRAMEWORK)):
                _, package, rel = name.split("/", 2)
                if selected(rel):
                    put(base, package + "/" + rel, tar.extractfile(member).read())
    check((base / "bin/internal/engine.version").read_text().strip() == LOCK["engine"],
          "Pinned engine and framework differ")
    check((base / "dart-sdk/version").read_text().strip() == LOCK["dartVersion"], "Wrong Dart SDK")
    fonts = (base / "bin/internal/material_fonts.version").read_text().strip()
    check(SOURCES["fonts.zip"]["url"] == "https://storage.googleapis.com/" + fonts,
          "Wrong Material font archive")
    pubs = (base / "pubspec.lock").read_text()
    packages = [*FRAMEWORK, "sky_engine"]
    for archive, spec in SOURCES.items():
        if not archive.endswith(".tar.gz") or archive == "framework.tar.gz":
            continue
        name = archive.split("-")[0]
        entry = re.search(r"(?ms)^  " + re.escape(name) + r":\s*\n(.*?)(?=^  [a-z_]|^\w|\Z)", pubs)
        check(entry and "source: hosted" in entry[1] and '"https://pub.dev"' in entry[1], name)
        sha = re.search(r'sha256: "?(\w+)"?', entry[1])[1]
        version = re.search(r'version: "(.*?)"', entry[1])[1]
        check(spec["sha256"] == sha and archive == f"{name}-{version}.tar.gz", name)
        with tar_open(DOWNLOADS / archive) as tar:
            for member in tar:
                if member.isreg() and selected(member.name):
                    put(base, name + "/" + member.name, tar.extractfile(member).read())
        packages.append(name)
    config = {"configVersion": 2, "packages": []}
    for name in packages:
        spec = (base / name / "pubspec.yaml").read_text()
        lang = re.search(r"""(?m)^  sdk:\s+['"]?(?:\^|>=)(\d+\.\d+)""", spec)
        check(lang and (base / name / "lib").is_dir(), f"Package metadata for {name}")
        config["packages"].append(dict(name=name, rootUri=f"{name}/", packageUri="lib/",
                                       languageVersion=lang[1]))
    put(base, "packages.json", (json.dumps(config, indent=2) + "\n").encode())


def compile_shaders(base):
    """Build the Android Material touch effect for both Flutter import paths."""
    put(base, "assets/FontManifest.json", b"[]\n")
    for path, dest in [
        ("material_ui/lib/shaders", "packages/material_ui/shaders"),
        ("flutter/lib/src/material/shaders", "shaders"),
    ]:
        src = base / path / "ink_sparkle.frag"
        out = base / "assets" / dest / src.name
        out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run([base / "impellerc", "--sksl", "--runtime-stage-vulkan", "--iplr",
                        f"--sl={out}", f"--spirv={base.parent / 'temp.spirv'}", f"--input={src}",
                        "--input-type=frag", f"--include={src.parent}",
                        f"--include={base / 'shader_lib'}"], check=True, timeout=30,
                       env={"PATH": "/usr/bin:/bin", "HOME": str(base.parent),
                            "TMPDIR": str(base.parent)})


def verify():
    check(local(SDK).is_dir(), "Run python3 -B -m research.flutter.setup")
    actual = runtime_hash(SDK)
    check(actual == LOCK.get("runtimeSha256"), "Unexpected Flutter runtime " + actual)


def main():
    check(Path.cwd() == ROOT and (platform.system(), platform.machine()) == ("Linux", "x86_64"),
          "Run from app/ on Linux x64")
    local(DOWNLOADS).mkdir(parents=True, exist_ok=True)
    check(sum(spec["size"] for spec in SOURCES.values()) < 400_000_000, "Unexpected download size")
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, SOURCES))
    if not local(SDK).exists():
        with TemporaryDirectory(dir=INSTALL) as folder:
            base = Path(folder) / "runtime"
            base.mkdir()
            extract(base)
            compile_shaders(base)
            actual = runtime_hash(base)
            check(actual == LOCK.get("runtimeSha256"), "Unexpected Flutter runtime " + actual)
            base.rename(SDK)
    verify()
    print("Verified Flutter", LOCK["flutterVersion"], "Dart", LOCK["dartVersion"],
          "•", len(SOURCES), "artifacts")


if __name__ == "__main__":
    main()
