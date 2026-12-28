"""Guard the difference between Java on the host and public Android API 35."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research.android.public_api import PUBLIC, android_classpath, compile_activity, javac, verify
from research.android.run import run
from research.android.setup import INSTALL, artifacts


class AndroidPublicApi(unittest.TestCase):
    def test_activity(self):
        with android_classpath() as (work, flags):
            for source in ("tests/fixtures/android", "tests/fixtures/selection",
                           "tests/fixtures/window", "tests/fixtures/redraw", "examples/moonbook"):
                with self.subTest(source=source):
                    total, diagnostic = compile_activity(work, flags, Path(source) / "MainActivity.java")
                    self.assertGreater(total, 0)
                    self.assertEqual(diagnostic, "")

    def test_reference_surface(self):
        # Compile only. No reflection, class loading, runtime calls or JVM shadows.
        cases = {
            "public": ("boolean visible(android.view.View v) { return v.isShown(); }", {}),
            "internal": ("boolean visible(android.view.View v) { return v.isAggregatedVisible(); }",
                         {"java": "isAggregatedVisible", "android": "isAggregatedVisible"}),
            "desktop": ("java.awt.Point p;", {"android": "compiler.err.doesnt.exist: java.awt"}),
            "runner": ("org.junit.Test t;", {"java": "compiler.err.doesnt.exist: org.junit",
                                            "android": "compiler.err.doesnt.exist: org.junit"}),
        }
        with android_classpath() as (work, android):
            host = os.pathsep.join(str((INSTALL / "deps" / f).with_suffix(".jar"))
                                   for f in artifacts())
            flags = ["--release", "17", "-sourcepath", work / "empty", "-cp"]
            for mode, options in (("host", [*flags, host]), ("java", [*flags, PUBLIC]),
                                  ("android", android)):
                for case, (body, failures) in cases.items():
                    with self.subTest(mode=mode, case=case), TemporaryDirectory(dir=work) as folder:
                        dest = Path(folder)
                        src = dest / "Surface.java"
                        src.write_text("class Surface { " + body + " }\n")
                        proc = javac(work, *options, "-d", dest, src)
                        if mode in failures:
                            self.assertEqual(proc.returncode, 1, proc.stdout)
                            self.assertFalse(list(dest.glob("*.class")))
                            self.assertEqual(proc.stdout.count("compiler.err."), 1, proc.stdout)
                            self.assertIn(failures[mode], proc.stdout)
                        else:
                            self.assertEqual(proc.returncode, 0, proc.stdout)
                            self.assertTrue((dest / "Surface.class").is_file())

    def test_hosted_public_classes(self):
        # The host adds a View.getWindow() that shadows Activity.getWindow()
        # inside the nested View. Only the host's app compilation should reject it.
        source = Path("tests/fixtures/bars/MainActivity.java")
        qualified = source.read_text()
        self.assertEqual(qualified.count("MainActivity.this.getWindow()"), 2)
        with TemporaryDirectory(dir=".local") as folder:
            root = Path(folder)
            unqualified = root / "MainActivity.java"
            unqualified.write_text(qualified.replace("MainActivity.this.getWindow()", "getWindow()"))
            host = os.pathsep.join(str((INSTALL / "deps" / f).with_suffix(".jar"))
                                   for f in artifacts())
            dest = root / "classes"
            dest.mkdir()
            result = javac(root, "--release", "17", "-cp", host, "-d", dest, unqualified)
            self.assertEqual(result.returncode, 1, result.stdout)
            self.assertIn("android.view.IWindow", result.stdout)
            self.assertIn("getInsetsController", result.stdout)
            self.assertIn("isNavigationBarContrastEnforced", result.stdout)
            actions = [{"shot": "start"}, {"tap": [140, 390]}, {"shot": "next"}]
            run(source, root / "default", 360, 640, actions)
            run(unqualified, root / "public", 360, 640, actions, public_api=True)
            for name in ("start.json", "start.png", "next.json", "next.png"):
                with self.subTest(frame=name):
                    self.assertEqual((root / "public" / name).read_bytes(),
                                     (root / "default" / name).read_bytes())
            self.assertNotEqual((root / "public/start.png").read_bytes(),
                                (root / "public/next.png").read_bytes())

    def test_hosted_app_cannot_use_host_dependency_at_compile_time(self):
        with TemporaryDirectory(dir=".local") as folder:
            root = Path(folder)
            src = root / "MainActivity.java"
            src.write_text("package studio.app; public class MainActivity extends android.app.Activity"
                           " { org.junit.Test t; }")
            with self.assertRaisesRegex(ValueError, "compiler.err.doesnt.exist: org.junit"):
                run(src, root / "rejected", public_api=True)
            self.assertFalse((root / "rejected").exists())

    def test_pin_mismatch(self):
        with self.assertRaisesRegex(ValueError, "Invalid android.jar"):
            verify(PUBLIC, (PUBLIC.stat().st_size, "0" * 64))
