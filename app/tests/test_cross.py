"""Synthetic four-maker comparison. All lab data live under a disposable app-local root."""
from contextlib import redirect_stdout
import io
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch
from zlib import crc32

from PIL import Image, PngImagePlugin

import lab
from research import cross, firstlook, glance, submit


class CrossTests(unittest.TestCase):
    def setUp(self):
        area = lab.ROOT / ".local"
        self.assertEqual(area.resolve(), area)
        area.mkdir(exist_ok=True)
        tmp = tempfile.TemporaryDirectory(dir=area)
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        local = self.local = root / ".local"
        for module, attrs in (
            (lab, dict(ROOT=root, RUNS=root / "runs")), (submit, dict(ROOT=root)),
            (glance, dict(ROOT=root)), (firstlook, dict(ROOT=root, LOCAL=local, QUEUE=local / "queue")),
        ):
            mock = patch.multiple(module, **attrs)
            mock.start()
            self.addCleanup(mock.stop)
        self.round = lab.RUNS / "0009"
        self.dest = local / "review"
        self.views = ["01.png", "02.png"]
        self.makers = [local / f"maker-{n}" for n in range(4)]
        for n, maker in enumerate(self.makers):
            maker.mkdir(parents=True)
            source = maker / "index.html"
            source.write_text("draft")
            submit.submit(source, "first")
            source.write_text(f"<p>{n}</p>")
            submit.submit(source, "delivery")
            source.write_text("later edit")
            side = self.round / ("before" if n < 2 else "after")
            slot = ("01", "02")[n % 2]
            shutil.copytree(maker / "submissions/delivery", side / "out" / slot)
            views = side / "views" / slot
            views.mkdir(parents=True)
            for i, name in enumerate(self.views):
                Image.new("RGB", (5, 7 + i), (n, i, 0)).save(views / name, dpi=(72, 72))
        lab.save(self.round / "state.json", dict(stage="making", id="0009", inputs={}))

    def pair(self, flip=0):
        with patch.object(lab.secrets, "randbelow", return_value=flip), redirect_stdout(io.StringIO()):
            lab.pair(self.round, lab.read(self.round))
        return self.round / "pair"

    def test_all_four_combinations_and_firstlook(self):
        args = ["check", "0009", *(f".local/{p.name}" for p in self.makers), "--views", *self.views]
        with redirect_stdout(io.StringIO()):
            cross.main(args)
        pair = self.pair(1)
        signature = lab.signature(pair)
        for a, b in (("01", "01"), ("01", "02"), ("02", "01"), ("02", "02")):
            dest = self.local / f"packet-{a}-{b}"
            output = io.StringIO()
            with redirect_stdout(output):
                cross.main(["split", "0009", a, b, ".local/" + dest.name])
            self.assertNotRegex(output.getvalue(), "before|after|order|maker|0009")
            self.assertEqual({p.name for p in dest.iterdir()}, {"A", "B"})
            self.assertEqual({p.stat().st_mtime_ns for p in dest.rglob("*")}, {0})
            for tag, slot in zip("AB", (a, b)):
                self.assertEqual({p.name for p in (dest / tag).iterdir()}, {"out", "views"})
                for part in ("out", "views"):
                    self.assertEqual(lab.signature(dest / tag / part), lab.signature(pair / tag / part / slot))
        self.assertEqual(lab.signature(pair), signature)
        left, right = self.local / "x", self.local / "y"
        with patch.object(firstlook.secrets, "choice", return_value="BA"):
            firstlook.prepare(dest, left, right, ["views/01.png", "views/02.png"])
        for folder, tag in ((left, "B"), (right, "A")):
            self.assertEqual([p.name for p in folder.iterdir()], ["01.png"])
            self.assertEqual((folder / "01.png").read_bytes(), (dest / tag / "views/01.png").read_bytes())

    def exposure_readers(self, *, replay=None, n_views=1):
        self.pair()
        readers = []
        for i, (a, b) in enumerate(("11", "22", "12", "21")):
            dest = self.local / ("packet" + a + b)
            cross.split("0009", "0"+a, "0"+b, dest)
            two = [self.local / (tag + a + b) for tag in ("x", "y")]
            order = ("BA", "AB")[i % 2]
            with patch.object(firstlook.secrets, "choice", return_value=order):
                firstlook.prepare(dest, *two, ["views/" + n for n in self.views[:n_views]],
                                  revisit=replay)
            for folder, choice in zip(two, ("first", ("second", "tie", "first", "second")[i])):
                for j in range(1, 2*n_views+1):
                    firstlook.note(folder, j, f"{j}번째에 본 내용")
                firstlook.prefer(folder, choice, "관찰한 차이", first_again="03" if replay else None)
            readers += two
        return readers

    def test_answers_by_actual_first_encounter_and_not_by_preference(self):
        readers = self.exposure_readers()
        result = cross.exposures("0009", "01.png", readers)
        self.assertEqual(result["first"], {
            "A01": ["y11/01.md", "y12/01.md"], "A02": ["x22/01.md", "x21/01.md"],
            "B01": ["x11/01.md", "y21/01.md"], "B02": ["y22/01.md", "x12/01.md"],
        })
        self.assertEqual(result["second"]["A01"], ["x11/02.md", "x12/02.md"])
        self.assertEqual(result["preference"], {
            "A01-B01": "B", "A02-B02": "unknown", "A01-B02": "unknown", "A02-B01": "A",
        })
        for key in ("first", "second"):
            self.assertEqual(sorted(len(x) for x in result[key].values()), [2]*4)
        for bad in (readers[:-1], readers[:6]+readers[:2],
                    readers[:4]+readers[6:]+readers[4:6]):
            with self.assertRaises(ValueError):
                cross.exposures("0009", "01.png", bad)
        for wrong in ("02.png", "../01/01.png"):
            with self.assertRaises(ValueError):
                cross.exposures("0009", wrong, readers)
        record = readers[-1] / "01.md"
        record.unlink()
        record.write_text("바꾼 관찰")
        with self.assertRaises(ValueError):
            cross.exposures("0009", "01.png", readers)

    def test_multi_screen_or_revisited_notes_are_a_different_protocol(self):
        readers = self.exposure_readers(replay="same")
        with self.assertRaises(ValueError):
            cross.exposures("0009", "01.png", readers)

    def test_more_than_one_screen_per_variant_has_no_single_second_record(self):
        readers = self.exposure_readers(n_views=2)
        with self.assertRaises(ValueError):
            cross.exposures("0009", "01.png", readers)

    def test_nested_scene_paths_survive_copy(self):
        for folder in self.round.glob("*/views/*"):
            (folder / "scene").mkdir()
            for name in self.views:
                (folder / name).rename(folder / "scene" / name)
        cross.verify("0009", self.makers, ["scene/" + name for name in self.views])
        pair = self.pair()
        cross.split("0009", "01", "02", self.dest)
        self.assertEqual((pair / "B/views/02/scene/01.png").read_bytes(),
                         (self.dest / "B/views/scene/01.png").read_bytes())

    def test_distinct_and_matching_deliveries_only(self):
        for makers in (self.makers[:-1], self.makers[::-1], [self.makers[0]] * 4):
            with self.assertRaises(ValueError):
                cross.verify("0009", makers, self.views)
        out = self.round / "before/out/01/index.html"
        out.unlink()
        out.write_text("later edit")
        with self.assertRaises(ValueError):
            cross.verify("0009", self.makers, self.views)

    def test_matching_signatures_can_still_disclose_a_filename(self):
        for directory in (self.makers[0] / "submissions/delivery", self.round / "before/out/01"):
            (directory / "index.html").rename(directory / "maker-0.html")
        with self.assertRaises(ValueError):
            cross.verify("0009", self.makers, self.views)
        self.pair()
        with self.assertRaises(ValueError):
            cross.split("0009", "01", "02", self.dest)
        self.assertFalse(self.dest.exists())

    def test_exact_relative_paths_and_clean_static_png(self):
        for names in ([], ["01.png"] * 2, ["01.png"], ["../01.png", "02.png"]):
            with self.assertRaises(ValueError):
                cross.verify("0009", self.makers, names)
        view = self.round / "after/views/02/02.png"
        renamed = view.rename(view.with_name("03.png"))
        with self.assertRaises(ValueError):
            cross.verify("0009", self.makers, self.views)
        renamed.rename(view)
        original = view.read_bytes()
        data = original.index(b"IDAT")
        crc = data + 4 + int.from_bytes(original[data-4:data], "big")
        timestamp = b"tIME" + bytes([7, 233, 1, 31, 15, 30, 20])
        chunk = (7).to_bytes(4, "big") + timestamp + crc32(timestamp).to_bytes(4, "big")
        for bad in (original + b"trailing metadata", original[:-12] + chunk + original[-12:],
                    original[:crc] + bytes([original[crc] ^ 1]) + original[crc+1:]):
            view.write_bytes(bad)
            with self.assertRaises(ValueError):
                cross.verify("0009", self.makers, self.views)
        info = PngImagePlugin.PngInfo()
        info.add_text("author", "maker")
        for size, meta in (((5, 8), info), ((5, 7), None)):
            Image.new("RGB", size).save(view, pnginfo=meta)
            with self.assertRaises(ValueError):
                cross.verify("0009", self.makers, self.views)
        view.unlink()
        with self.assertRaises(ValueError):
            cross.verify("0009", self.makers, self.views)

    def test_android_sbit_with_no_hidden_payload(self):
        view = self.round / "before/views/01/01.png"
        # Android Bitmap.compress emits an sBIT record ignored by Pillow's info dict.
        original = view.read_bytes()
        data = original.index(b"IDAT") - 4

        def bits(n, value=8):
            chunk = b"sBIT" + bytes([value]) * n
            return n.to_bytes(4, "big") + chunk + crc32(chunk).to_bytes(4, "big")

        view.write_bytes(original[:data] + bits(3) + original[data:])
        cross.verify("0009", self.makers, self.views)
        for extra in (bits(4), bits(3, 7), bits(3) * 2):
            view.write_bytes(original[:data] + extra + original[data:])
            with self.assertRaises(ValueError):
                cross.verify("0009", self.makers, self.views)
        view.write_bytes(original[:-12] + bits(3) + original[-12:])
        with self.assertRaises(ValueError):
            cross.verify("0009", self.makers, self.views)
        android = Path("runs/0005/before/views/01.png").absolute()
        self.assertEqual(cross._size(android), (360, 720))

    def test_links_do_not_cross_boundaries(self):
        maker = self.local / "alias"
        maker.symlink_to(self.makers[0])
        with self.assertRaises(ValueError):
            cross.verify("0009", [maker, *self.makers[1:]], self.views)
        pair = self.pair()
        view = pair / "A/views/01/01.png"
        view.unlink()
        view.symlink_to(pair / "B/views/01/01.png")
        with self.assertRaises(ValueError):
            cross.split("0009", "01", "02", self.dest)
        self.assertFalse(self.dest.exists())

    def test_destinations_and_pair_stamp(self):
        with self.assertRaises(ValueError):
            cross.split("0009", "01", "02", self.dest)
        pair = self.pair()
        link = self.local / "dangling"
        link.symlink_to(self.dest)
        for dest in (link, self.round / "copy", self.local / "nested/copy", self.makers[0]):
            with self.assertRaises((ValueError, FileExistsError)):
                cross.split("0009", "01", "02", dest)
        for number, slot in (("../0009", "01"), ("0009", "../01")):
            with self.assertRaises(ValueError):
                cross.split(number, slot, "02", self.dest)
        self.assertEqual((self.makers[0] / "index.html").read_text(), "later edit")
        # Changing even an unselected file must invalidate the entire packet.
        (pair / "B/views/01/02.png").write_bytes(b"changed")
        with self.assertRaises(ValueError):
            cross.split("0009", "01", "02", self.dest)
        self.assertFalse(self.dest.exists())

    def test_incomplete_copy_never_reaches_readers(self):
        self.pair()
        def interrupt(src, out):
            self.assertFalse(self.dest.exists())
            out.write(b"partial")

        existing = set(self.local.iterdir())
        with patch.object(shutil, "copyfileobj", side_effect=interrupt), self.assertRaises(ValueError):
            cross.split("0009", "01", "02", self.dest)
        self.assertEqual(set(self.local.iterdir()), existing)
