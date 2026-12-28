"""Compile a single View-based MainActivity and exercise it with Android 15 on the JVM."""

import argparse
from contextlib import ExitStack
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from lab import ROOT, check
from research.android.setup import INSTALL, HERE, artifacts

OPENS = [
    "java.base/java.lang", "java.base/java.util", "java.base/java.io", "java.base/java.net",
    "java.base/java.security", "java.base/java.text", "java.base/jdk.internal.access",
    "java.desktop/java.awt.font", "jdk.compiler/com.sun.tools.javac.api",
]


def local(path):
    path = Path(path).absolute()
    check(path.is_relative_to(ROOT) and path == path.resolve(), "Use a local app/ path")
    return path


def run(source, output, width=360, height=720, actions=None, *, resources=None, archive_content=False,
        fresh_boot=False, public_api=False):
    source, output = local(source), local(output)
    check(Path.cwd() == ROOT, "Run in app/")
    check(source.is_file() and source.name == "MainActivity.java", "Expected MainActivity.java")
    check(output.is_relative_to(ROOT / ".local") and output != ROOT / ".local"
          and not output.is_relative_to(INSTALL), "Write captures in a separate .local/ directory")
    check(100 <= width <= 2048 and 100 <= height <= 2048, "Invalid viewport")
    check(isinstance(actions, (list, type(None))), "Actions must be a JSON array")
    jdk = local(INSTALL / "jdk/bin")
    deps = local(INSTALL / "deps")
    jars = [local((deps / name).with_suffix(".jar")) for name in artifacts()]
    check((jdk / "java").is_file() and all(p.is_file() for p in jars),
          "Run bash research/env.sh android-setup")
    output.parent.mkdir(parents=True, exist_ok=True)
    with ExitStack() as scope:
        work = Path(scope.enter_context(TemporaryDirectory(dir=ROOT / ".local", prefix="android-")))
        out = work / "views"
        out.mkdir()
        app_sources = [source]
        roots = [work]
        if public_api:
            # Resolve the app against the same API as the APK. The host also
            # exposes hidden members, which can silently change name lookup.
            from research.android.public_api import android_classpath, compiled_classes
            sdk, args = scope.enter_context(android_classpath())
            classes, _, notes = scope.enter_context(compiled_classes(sdk, args, source))
            if notes:
                print(notes, file=sys.stderr)
            roots.append(classes)
            app_sources = []
        cp = os.pathsep.join(map(str, [*roots, *jars]))
        config = work / "com/android/tools/test_config.properties"
        config.parent.mkdir(parents=True)
        manifest = (HERE / "TestManifest.xml").as_uri()
        settings = f"android_merged_manifest={manifest}\nandroid_custom_package=studio.app\n"
        if resources is not None:
            apk = local(resources)
            check(apk.is_relative_to(ROOT / ".local") and apk.is_file() and apk.suffix == ".apk",
                  "Expected a locally built resource APK")
            settings += f"android_resource_apk={apk.as_uri()}\n"
        config.write_text(settings)
        job = work / "job.json"
        job.write_text(json.dumps(dict(width=width, height=height, actions=actions or [],
                                       archiveContent=archive_content, freshBoot=fresh_boot,
                                       output=str(out)), ensure_ascii=False))
        # Scope user, runtime, cache and JNI extraction paths to this single run.
        env = dict(os.environ)
        for name in ["JAVA_TOOL_OPTIONS", "_JAVA_OPTIONS", "JDK_JAVA_OPTIONS",
                     "JDK_JAVAC_OPTIONS", "CLASSPATH"]:
            env.pop(name, None)
        for name in ["HOME", "TMPDIR", "XDG_CACHE_HOME", "XDG_CONFIG_HOME",
                     "XDG_DATA_HOME", "XDG_RUNTIME_DIR"]:
            child = work / name.lower()
            child.mkdir(mode=0o700)
            env[name] = str(child)
        flags = ["-Duser.home=" + env["HOME"], "-Djava.io.tmpdir=" + env["TMPDIR"],
                 "-Djava.awt.headless=true", "-XX:-UsePerfData"]
        subprocess.run([
            jdk / "javac", *["-J" + f for f in flags], "-Xlint:deprecation", "-proc:none", "-encoding", "UTF-8",
            "--release", "17", "-cp", cp, "-d", work, *app_sources, HERE / "Probe.java",
        ], env=env, check=True)
        subprocess.run([
            jdk / "java", *flags, "-Xmx1200m", f"-Dstudio.job={job}",
            f"-Drobolectric.dependency.dir={deps}", "-Drobolectric.usePreinstrumentedJars=false",
            "-Drobolectric.offline=true", *[f"--add-opens={name}=ALL-UNNAMED" for name in OPENS],
            "-cp", cp, "org.junit.runner.JUnitCore", "Probe",
        ], env=env, check=True)
        check(any(out.glob("*.png")), "No rendered frame")
        output.mkdir(exist_ok=True)
        for file in out.iterdir():
            check(file.is_file() and not file.is_symlink() and file.suffix in (".png", ".json"),
                  "Unexpected output")
            # Repeating a run may replace its own capture but must never follow a link.
            file.replace(local(output / file.name))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("destination", type=Path)
    cli.add_argument("--size", type=int, nargs=2, default=[360, 720])
    cli.add_argument("--actions", type=Path)
    cli.add_argument("--resources", type=Path, help="Use the resources of a local test APK")
    cli.add_argument("--public-api", action="store_true", help="Compile the app against public API 35 before hosting it")
    cli.add_argument("--fresh-boot", action="store_true", help="Keep Robolectric's initial clock")
    args = cli.parse_args()
    actions = json.loads(local(args.actions).read_text()) if args.actions else None
    run(args.source, args.destination, *args.size, actions, resources=args.resources,
        fresh_boot=args.fresh_boot, public_api=args.public_api)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        raise SystemExit(error.returncode) from None
