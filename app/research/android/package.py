"""Package a reviewed studio.app.MainActivity as a local, one-off API 35 trial."""
import argparse
from hashlib import sha256
from pathlib import Path
import re
import secrets
import struct
from subprocess import run, PIPE, STDOUT
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED

from lab import check, ROOT
from research.android.public_api import (
    PUBLIC, JAVAC, android_classpath, compiled_classes, javac, prepare, verify,
)
from research.android.run import local
from research.android.setup import GOOGLE, HERE


BIN = JAVAC.parent
BASE = ROOT / ".local/android-build"
R8, SIGN, AAPT = BASE / "r8.jar", BASE / "apksig.jar", BASE / "aapt2-linux.jar"
TOOLS = {
    R8: ("com/android/tools/r8/9.6.3/r8-9.6.3.jar", 21410657,
         "1b6a1ae2e088c7821256c71e1e5df7b0d0b1e4ed397bede779bfe116754895ac"),
    SIGN: ("com/android/tools/build/apksig/8.7.3/apksig-8.7.3.jar", 506969,
           "c070ed1394629d74641aa0906f60b2ffa1ee77e6366a1f93437f59717b1aeb89"),
    AAPT: ("com/android/tools/build/aapt2/8.7.3-12006047/aapt2-8.7.3-12006047-linux.jar", 2303812,
           "028916a040b58f34c9c89984e1bc48f8da6581662014f2b66391860def8b9c36"),
}
AAPT_BIN = "5c2d1f8c7a78809bddac9be986b28f1d59c5d7bc6d3c28ce58a6dd13ff328bd5"
LAUNCHER = "studio.app.MainActivity"


def setup(download=False):
    prepare(download=download)
    local(BASE).mkdir(exist_ok=True)
    for file, (path, size, pin) in TOOLS.items():
        if not local(file).exists():
            check(download, "Run python3 -B -m research.android.package --setup")
            with TemporaryDirectory(dir=BASE) as folder, urlopen(GOOGLE + path, timeout=120) as src:
                tmp = Path(folder) / file.name
                tmp.write_bytes(src.read(size + 1))
                verify(tmp, (size, pin))
                tmp.rename(file)
        verify(file, (size, pin))


def command(work, *args, signing=False):
    env = {"LANG": "C.UTF-8", "PATH": "/usr/bin:/bin"}
    for key in ("HOME", "TMPDIR", "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME",
                "XDG_RUNTIME_DIR", "XDG_STATE_HOME", "ANDROID_USER_HOME"):
        path = work / key.lower()
        path.mkdir(mode=0o700, exist_ok=True)
        env[key] = str(path)
    if signing:
        env["TRIAL_STORE"] = signing
    result = run(args, env=env, stdout=PIPE, stderr=STDOUT, text=True, timeout=90)
    check(result.returncode == 0, result.stdout or f"{Path(args[0]).name} failed")
    return result.stdout


def jvm(work):
    return ["-Duser.home=" + str(work / "home"), "-Djava.io.tmpdir=" + str(work / "tmpdir"),
            "-XX:-UsePerfData", "-XX:ErrorFile=" + str(work / "tmpdir/hs_err_pid%p.log"),
            "-XX:ActiveProcessorCount=2", "-Xmx512m"]


def dex_definitions(data):
    """Read class_defs from this builder's single DEX, distinct from mere references."""
    def word(offset):
        return struct.unpack_from("<I", data, offset)[0]

    check(data[:8] == b"dex\n039\0" and word(32) == len(data) and word(36) == 112,
          "Unexpected DEX format")
    strings, types, defs = word(60), word(68), word(100)
    names = set()
    for i in range(word(96)):
        type_id = word(defs + 32*i)
        name_id = word(types + 4*type_id)
        ptr = word(strings + 4*name_id)
        while data[ptr] & 128:
            ptr += 1
        start = ptr + 1
        names.add(data[start:data.index(0, start)])
    return names


def dex(work, root, classes):
    folder = work / "dex"
    folder.mkdir()
    command(work, BIN / "java", *jvm(work), "-cp", R8, "com.android.tools.r8.D8",
            "--lib", PUBLIC, "--min-api", "35", "--map-diagnostics", "warning", "error",
            "--output", folder, *classes)
    check([p.name for p in folder.iterdir()] == ["classes.dex"], "Expected one DEX")
    data = (folder / "classes.dex").read_bytes()
    expected = {b"L" + p.relative_to(root).with_suffix("").as_posix().encode() + b";"
                for p in classes}
    names = dex_definitions(data)
    check(expected <= names and b"Lstudio/app/MainActivity;" in names, "Missing DEX definition")
    return data


def aapt_binary(work):
    with ZipFile(AAPT) as jar:
        tool = work / "aapt2"
        data = jar.read("aapt2")
        check(sha256(data).hexdigest() == AAPT_BIN, "Unexpected AAPT2 binary")
        tool.write_bytes(data)
        tool.chmod(0o700)
    return tool


def resources(work, tool, source):
    res = local(source / "res")
    check(res.is_dir() and all(not p.is_symlink() for p in res.rglob("*")), "Need local res/")
    manifest = local(source / "AndroidManifest.xml")
    compiled, apk = work / "resources.zip", work / "base.apk"
    command(work, tool, "compile", "--dir", res, "-o", compiled)
    command(work, tool, "link", "-I", PUBLIC, "--manifest", manifest, "-o", apk, compiled)
    return apk


def inspect_manifest(work, tool, apk):
    badge = command(work, tool, "dump", "badging", apk)
    tree = command(work, tool, "dump", "xmltree", apk, "--file", "AndroidManifest.xml")
    launcher = [row.split("'")[1] for row in badge.splitlines() if row.startswith("launchable-activity:")]
    check(launcher == [LAUNCHER] and tree.count("E: activity ") == 1
          and ":exported(0x01010010)=true" in tree, "Check launcher name and exported flag")
    check(all(key in badge for key in ("compileSdkVersion='35'", "minSdkVersion:'35'",
          "targetSdkVersion:'35'")), "Expected API 35")
    check("uses-permission" not in tree, "Trial projects should not request permissions")
    match = re.search(r"package: name='([^']+)'", badge)
    check(match and match[1] != "studio.app", "Give each trial its own application ID")
    return match[1]


def inspect_zip(file, data):
    raw = file.read_bytes()
    with ZipFile(file) as apk:
        check(apk.testzip() is None and len(apk.namelist()) == len(set(apk.namelist())),
              "Invalid APK archive")
        check(apk.read("classes.dex") == data, "DEX data differs")
        info = apk.getinfo("resources.arsc")
        name_len, extra_len = struct.unpack_from("<HH", raw, info.header_offset + 26)
        offset = info.header_offset + 30 + name_len + extra_len
        check(info.compress_type == ZIP_STORED and offset % 4 == 0, "Resource table alignment")


def sign(work, apk):
    # One disposable test identity per build. No personal or release keystore.
    password = secrets.token_hex(24)
    store, target = work / "trial.p12", work / "trial.apk"
    command(work, BIN / "keytool", *["-J" + f for f in jvm(work)], "-genkeypair",
            "-keystore", store, "-storetype", "PKCS12", "-alias", "trial",
            "-storepass:env", "TRIAL_STORE", "-dname", "CN=Local UI Trial",
            "-keyalg", "RSA", "-keysize", "3072", "-validity", "365",
            "-noprompt", signing=password)
    helper = work / "helper"
    helper.mkdir()
    result = javac(work, "--release", "17", "-cp", SIGN, "-d", helper, HERE / "SignTrial.java")
    check(not result.returncode, result.stdout)
    message = command(work, BIN / "java", *jvm(work), "-cp", f"{helper}:{SIGN}", "SignTrial",
                      store, apk, target, signing=password)
    check("Verified APK signature for API 35" in message, "Signature verification incomplete")
    return target


def destination(path):
    output = local(path)
    check(output.is_relative_to(ROOT / ".local") and output.suffix == ".apk"
          and not output.exists(), "Choose a new .local/ APK file")
    return output


def test_resources(path):
    """Compile the shared host fixture for identical, resource-free comparison inputs."""
    output = destination(path)
    setup()
    with TemporaryDirectory(dir=BASE) as folder:
        work = Path(folder)
        tool = aapt_binary(work)
        apk = work / "test.apk"
        command(work, tool, "link", "-I", PUBLIC, "--manifest", HERE / "TestManifest.xml", "-o", apk)
        output.parent.mkdir(parents=True, exist_ok=True)
        with output.open("xb") as dest:
            dest.write(apk.read_bytes())
    print("Resources for host tests only • no DEX or signature •", output.name)


def build(source, output):
    source, output = local(source), destination(output)
    setup()
    with android_classpath() as (work, flags):
        with compiled_classes(work, flags, source / "MainActivity.java") as (root, classes, notes):
            if notes:
                print(notes)
            data = dex(work, root, classes)
        tool = aapt_binary(work)
        unsigned = resources(work, tool, source)
        inspect_manifest(work, tool, unsigned)
        # Append to AAPT2's aligned resource package, preserving its local ZIP headers.
        with ZipFile(unsigned, "a") as apk:
            apk.writestr("classes.dex", data, compress_type=ZIP_DEFLATED)
        inspect_zip(unsigned, data)
        target = sign(work, unsigned)
        inspect_zip(target, data)
        app_id = inspect_manifest(work, tool, target)
        output.parent.mkdir(parents=True, exist_ok=True)
        with output.open("xb") as dest:
            dest.write(target.read_bytes())
        print(f"API 35 • {app_id} • {len(classes)} class files • {len(dex_definitions(data))} "
              f"DEX definitions • v3 verified • {output.name}")
        return data


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--setup", action="store_true")
    cli.add_argument("--test-resources", type=Path, help="Compile TestManifest.xml only")
    cli.add_argument("source", type=Path, nargs="?")
    cli.add_argument("output", type=Path, nargs="?")
    args = cli.parse_args()
    if args.setup:
        setup(download=True)
        print("Verified D8, AAPT2 and apksig")
        if not args.source and not args.test_resources:
            return
    if args.test_resources:
        if args.source:
            cli.error("Use --test-resources without a project")
        return test_resources(args.test_resources)
    if not args.source or not args.output:
        cli.error("Provide project folder and .local/name.apk")
    build(args.source, args.output)


if __name__ == "__main__":
    try:
        main()
    except ValueError as error:
        raise SystemExit(str(error)) from None
