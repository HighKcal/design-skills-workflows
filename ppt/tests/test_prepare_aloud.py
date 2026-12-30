from contextlib import chdir
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from zipfile import ZipFile

from PIL import Image
from tools.prepare_aloud import prepare
from tools.prepare_reading import CONTINUOUS, DELIVERY, OBSERVE, PREDICT, RECALL, RECOMMEND
from tools.render import P, R


class AloudTests(TestCase):
    def setUp(self):
        tmp = Path(".work/listen/code")
        tmp.mkdir(parents=True, exist_ok=True)
        folder = self.enterContext(TemporaryDirectory(dir=tmp.resolve()))
        self.enterContext(chdir(folder))
        self.enterContext(patch("builtins.print"))
        Path("PPT_Design_Workflow.txt").touch()
        self.base = Path(".work/listen/0044/review")
        self.base.mkdir(parents=True)
        self.dest = self.base / "steps"
        for name in ("context", "ask", "A", "B"):
            (self.base / f"{name}.txt").write_text(f"PRIVATE_{name}!")
        self.pair = Path("runs/0044/pair")
        for side in "AB":
            self.deck(side)
            (self.pair / side / "views").mkdir()
            for n in range(1, 7):
                Image.new("RGB", (1, 1), (ord(side), n, 0)).save(self.image(side, n))

    def deck(self, side, hidden=None, count=6):
        out = self.pair / side / "out"
        out.mkdir(parents=True, exist_ok=True)
        with ZipFile(out / "deck.pptx", "w") as z:
            ids, rels = "", ""
            for n in range(1, count + 1):
                ids += f'<sldId r:id="r{n}"/>'
                rels += f'<R Id="r{n}" Type="ppt/slide" Target="slide{n}.xml"/>'
                z.writestr(f"ppt/slide{n}.xml", f'<sld xmlns="{P[1:-1]}" show="{int(n != hidden)}"/>')
            z.writestr("ppt/_rels/presentation.xml.rels", f"<rels>{rels}</rels>")
            z.writestr("ppt/presentation.xml",
                       f'<presentation xmlns="{P[1:-1]}" xmlns:r="{R[1:-1]}">'
                       f'<sldIdLst>{ids}</sldIdLst></presentation>')

    def image(self, side, n):
        return self.pair / side / f"views/{n:04d}.png"

    def read(self, reader, count):
        seq = [(self.dest / f"{reader}.{i}").read_text() for i in range(1, count + 1)]
        self.assertIn(f"{reader}.md에만", seq[0])
        self.assertIn("source tools/runtime.sh", seq[0])
        for i, text in enumerate(seq[:-1], 2):
            self.assertTrue(text.endswith(f"이 답을 저장한 후에만 다음 지시를 엽니다.\n{self.dest}/{reader}.{i}\n"))
        self.assertTrue(seq[-1].endswith("이 답까지 저장한 뒤 마칩니다.\n"))
        self.assertFalse((self.dest / f"{reader}.{count+1}").exists())
        self.assertNotIn(PREDICT, "".join(seq))
        self.assertNotIn(OBSERVE, "".join(seq))
        return seq

    def test_four_single_screens_preserve_bytes_and_hide_context(self):
        prepare("0044", self.base, 3, 5, talk=True)
        roles = {"elm": ("A", 3), "ash": ("B", 3), "yew": ("A", 5), "fir": ("B", 5)}
        self.assertEqual(set(roles), {p.stem for p in self.dest.glob("*.png")})
        for reader, (side, n) in roles.items():
            copy = self.dest / f"{reader}.png"
            self.assertEqual(copy.read_bytes(), self.image(side, n).read_bytes())
            first, why, detail = self.read(reader, 3)
            self.assertIn(str(copy), first)
            self.assertIn("한 번 읽는 법", first)
            self.assertNotIn("바꾼 것", first)
            self.assertIn("바꾼 것과 그대로 둔 것", why)
            for word in ("목소리의 크기", "간격"):
                self.assertNotIn(word, first + why)
                self.assertIn(word, detail)
            for word in ("PRIVATE_", "runs/", "request.md", f"{n}장", f"{n:04d}.png"):
                self.assertNotIn(word, first + why + detail)
        with self.assertRaises(FileExistsError):
            prepare("0044", self.base, 3, 5)

    def check_comparison(self, talk):
        prepare("0044", self.base, 3, 5, talk=talk)
        for reader, sides in (("lime", "AB"), ("oak", "BA")):
            seq = self.read(reader, 15 if talk else 14)
            self.assertIn("PRIVATE_context!", seq[0])
            for start, side in zip((0, 4), sides):
                self.assertIn(str(self.image(side, 1)) + "~0006.png", seq[start])
                self.assertNotIn(str(self.pair / side), "".join(seq[:start]))
                for i, word in enumerate(("맨 먼저 떠오른 본문", RECOMMEND, RECALL, DELIVERY)):
                    self.assertIn(word, seq[start + i])
                    self.assertNotIn(word, "".join(seq[start:start+i]))
                self.assertIn(CONTINUOUS, seq[start])
            self.assertIn("가장 독창적인", seq[8])
            self.assertIn("실제 상영할" if talk else "실제 전달할", seq[9])
            for i, n in enumerate((3, 5), 10):
                self.assertNotIn(f"{n}장", "".join(seq[:i]))
                self.assertIn(f"두 편의 {n}장", seq[i])
                self.assertIn("다시 열지 않고", seq[i])
                self.assertIn("어떻게 읽을지", seq[i])
            for side in sides:
                self.assertNotIn(f"PRIVATE_{side}!", "".join(seq[:12]))
            if talk:
                self.assertIn("최종 상영 선택", seq[12])
                self.assertLess(seq[12].index(f"PRIVATE_{sides[0]}!"), seq[12].index(f"PRIVATE_{sides[1]}!"))
            self.assertNotIn("PRIVATE_ask!", "".join(seq[:-2]))
            self.assertIn("PRIVATE_ask!", seq[-2])
            self.assertIn("\n".join(str(self.image(s, n)) for s in sides for n in (3, 5)), seq[-2])
            self.assertNotIn("request.md", "".join(seq[:-1]))
            self.assertIn("runs/0044/frozen/brief/request.md", seq[-1])

    def test_both_orders_before_voice_and_revisit(self):
        self.check_comparison(True)

    def test_no_voice_needed_for_delivery(self):
        for side in "AB":
            (self.base / f"{side}.txt").unlink()
        self.check_comparison(False)

    def test_no_partial_routes_on_invalid_index_or_slide(self):
        for a, b in ((1, 5), (3, 3), (5, 3), (3, 6), (3, 7)):
            with self.assertRaises(ValueError):
                prepare("0044", self.base, a, b)
        self.deck("B", count=5)
        with self.assertRaisesRegex(ValueError, "마지막"):
            prepare("0044", self.base, 3, 5)
        self.deck("B", hidden=2)
        with self.assertRaisesRegex(ValueError, "숨김"):
            prepare("0044", self.base, 3, 5)
        self.deck("B")
        self.image("B", 5).write_bytes(b"not a PNG")
        with self.assertRaises(OSError):
            prepare("0044", self.base, 3, 5)
        self.image("B", 5).unlink()
        with self.assertRaisesRegex(ValueError, "누락"):
            prepare("0044", self.base, 3, 5)
        self.assertFalse(self.dest.exists())

    def test_reject_unsafe_paths_and_malformed_prompts(self):
        for number, folder in (("../1", self.base), ("0044", "runs"), ("0044", ".work/../runs")):
            with self.assertRaises(ValueError):
                prepare(number, folder, 3, 5)
        for name in ("ask", "context"):
            p = self.base / f"{name}.txt"
            for text in ("", "one\ntwo"):
                p.write_text(text)
                with self.assertRaises(ValueError):
                    prepare("0044", self.base, 3, 5)
            p.write_text("one")
        (self.base / "B.txt").unlink()
        with self.assertRaises(FileNotFoundError):
            prepare("0044", self.base, 3, 5, talk=True)
        self.assertFalse(self.dest.exists())
