"""Build a local API 35 trial and inspect the actual resources returned to the host."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile, ZIP_DEFLATED

from PIL import Image

from research.android import package
from research.android.run import run


BOOK = Path("examples/moonbook")
ICON = Path("tests/fixtures/icon/MainActivity.java")


class AndroidPackage(unittest.TestCase):
    def test_class_definitions_and_icon(self):
        with TemporaryDirectory(dir=".local") as folder:
            work = Path(folder).absolute()
            apk = work / "book.apk"
            data = package.build(BOOK, apk)
            with self.assertRaisesRegex(ValueError, "new"):
                package.build(BOOK, apk)
            names = package.dex_definitions(data)
            for name in ("", "$Art", "$Words", "$Page"):
                self.assertIn(f"Lstudio/app/MainActivity{name};".encode(), names)
            self.assertNotIn(b"Landroid/app/Activity;", names)
            with ZipFile(apk) as z:
                self.assertIn("res/mipmap/launcher.xml", z.namelist())
            out = work / "preview"
            run(ICON, out, 576, 232, resources=apk)
            metadata = json.loads((out / "view.json").read_text())
            self.assertEqual(metadata["views"][-1]["label"],
                             "io.github.highkcal.designlab.moonbook:mipmap/launcher")
            self.assertEqual(metadata["host"]["minSdk"], 35)
            with Image.open(out / "view.png") as image, Image.open(BOOK / "launcher.png") as ref:
                self.assertEqual(image.size, (576, 232))
                self.assertEqual(image.convert("RGB").tobytes(), ref.convert("RGB").tobytes())

    def test_config_and_actual_padding(self):
        with TemporaryDirectory(dir=".local") as folder:
            work = Path(folder).absolute()
            compiled = work / "fixture.apk"
            package.test_resources(compiled)
            for name, path, top, min_sdk in [("source", None, 56, 0), ("compiled", compiled, 0, 24)]:
                run(BOOK / "MainActivity.java", work / name, resources=path)
                data = json.loads((work / name / "view.json").read_text())
                self.assertEqual(data["target"], 35)
                self.assertEqual(data["host"]["minSdk"], min_sdk)
                self.assertEqual(data["host"]["actionBar"], bool(top))
                self.assertEqual(data["host"]["theme"] == 0, path is None)
                self.assertEqual(data["views"][1]["padding"][1], top)
                title, = [n for n in data["views"] if n.get("text") == "달아, 아직 안 자?"]
                self.assertEqual(title["rect"][1], top)

    def test_manifest_and_alignment_controls(self):
        package.setup()
        with TemporaryDirectory(dir=".local") as folder:
            work = Path(folder).absolute()
            tool = package.aapt_binary(work)
            manifest = (BOOK / "AndroidManifest.xml").read_text()
            table = work / "table.zip"
            package.command(work, tool, "compile", "--dir", BOOK / "res", "-o", table)
            for tag, xml in [
                ("private", manifest.replace('exported="true"', 'exported="false"')),
                ("relative", manifest.replace('studio.app.MainActivity', '.MainActivity')),
                ("category", manifest.replace('android.intent.category.LAUNCHER',
                                              'android.intent.category.DEFAULT')),
            ]:
                text, apk = work / f"{tag}.xml", work / f"{tag}.apk"
                text.write_text(xml)
                package.command(work, tool, "link", "-I", package.PUBLIC,
                                "--manifest", text, "-o", apk, table)
                with self.assertRaisesRegex(ValueError, "launcher"):
                    package.inspect_manifest(work, tool, apk)
            # Negative fixtures exercise the packaging check independently of signing.
            for mode in (ZIP_DEFLATED, 0):
                file = work / f"bad-{mode}.zip"
                with ZipFile(file, "w") as archive:
                    if not mode:
                        archive.writestr("a", b"12")
                    archive.writestr("resources.arsc", b"synthetic", compress_type=mode)
                    archive.writestr("classes.dex", b"x")
                with self.assertRaisesRegex(ValueError, "alignment"):
                    package.inspect_zip(file, b"x")
