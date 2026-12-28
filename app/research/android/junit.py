"""Run an isolated Android integration test against a trusted, packaged View example."""
import os
from xml.etree import ElementTree

from lab import check
from research.android import package, public_api, run


def exercise(source, test, *, prepare=None):
    source, test = run.local(source), run.local(test)
    manifest = run.local(source / "AndroidManifest.xml")
    app_id = ElementTree.parse(manifest).getroot().attrib["package"]
    check(test.suffix == ".java" and test.stem.endswith("Test"), "Expected a Java test class")
    name = "studio.app." + test.stem
    with public_api.android_classpath() as (work, flags):
        apk = work / "trial.apk"
        dex = package.build(source, apk)
        check(f"Lstudio/app/{test.stem};".encode() not in package.dex_definitions(dex),
              "The test class must not ship in the APK")
        args = prepare(work) if prepare else []
        config = work / "com/android/tools/test_config.properties"
        config.parent.mkdir(parents=True)
        config.write_text(f"android_merged_manifest={manifest.as_uri()}\n"
                          f"android_custom_package={app_id}\n"
                          f"android_resource_apk={apk.as_uri()}\n")
        deps = run.local(run.INSTALL / "deps")
        jars = [run.local((deps / entry).with_suffix(".jar")) for entry in run.artifacts()]
        # Only the test gets the host's extended class path and Robolectric.
        with public_api.compiled_classes(work, flags, source / "MainActivity.java") as (app, _, _):
            cp = os.pathsep.join(map(str, [work, app, *jars]))
            result = public_api.javac(work, "--release", "17", "-cp", cp, "-d", work, test)
            check(result.returncode == 0, result.stdout)
            return package.command(
                work, package.BIN / "java", *package.jvm(work), "-Djava.awt.headless=true",
                *args, f"-Drobolectric.dependency.dir={deps}", "-Drobolectric.usePreinstrumentedJars=false",
                "-Drobolectric.offline=true", *[f"--add-opens={entry}=ALL-UNNAMED" for entry in run.OPENS],
                "-cp", cp, "org.junit.runner.JUnitCore", name)
