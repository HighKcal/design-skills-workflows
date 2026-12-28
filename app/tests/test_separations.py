"""Reject inconsistent registration and accidental substitutions on the wrong source."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image

from research.cases.separations import STAGES, SWITCHES, read_group, switch


class Separations(unittest.TestCase):
    def test_switch_preserves_original_bytes(self):
        raw = "먹\r\nint key = masks;\r\n".encode()
        instructions = ("int key", "x=0;", "y=0;")
        with patch.dict(SWITCHES, {sha256(raw).hexdigest(): instructions}):
            for stage, off in (("base", b"x=0;y=0;"), ("lower", b"y=0;"),
                               ("upper", b"x=0;"), ("both", b"")):
                self.assertEqual(switch(raw, stage), raw.replace(b"int", off + b"int"))
            with self.assertRaises(ValueError):
                switch(raw + b" ", "lower")
            with self.assertRaises(ValueError):
                switch(raw, "unknown")
            duplicate = raw * 2
            with patch.dict(SWITCHES, {sha256(duplicate).hexdigest(): instructions}):
                with self.assertRaises(ValueError):
                    switch(duplicate, "base")

    def test_check_full_screen_but_register_only_the_paper(self):
        with TemporaryDirectory(dir=".local") as folder:
            paths = {s: Path(folder, s + ".png") for s in STAGES}
            for s, color in zip(STAGES, ("white", "blue", "red", "purple"), strict=True):
                Image.new("RGB", (20, 18), color).save(paths[s])
            original = Path(folder, "reference.png")
            original.write_bytes(paths["both"].read_bytes())
            seen = {}

            def sample(plates=("bath", "fish", "left")):
                return read_group(paths, original, (20, 18), (2, 4, 17, 14), plates, seen)

            def mark(key, point):
                with Image.open(paths[key]) as im:
                    copy = im.copy()
                copy.putpixel(point, (0, 0, 0))
                copy.save(paths[key])

            self.assertEqual(sample()[0].size, (15, 10))
            mark("upper", (0, 0))
            sample()
            mark("upper", (2, 4))
            sample(("bath", "fish", "right"))
            with self.assertRaisesRegex(ValueError, "fishleft"):
                sample(("bridge", "fish", "left"))
            mark("both", (0, 0))
            with self.assertRaisesRegex(ValueError, "full render"):
                sample()
            original.write_bytes(paths["both"].read_bytes())
            Image.new("RGBA", (20, 18), (255, 255, 255, 254)).save(paths["base"])
            with self.assertRaisesRegex(ValueError, "Transparent"):
                sample()
