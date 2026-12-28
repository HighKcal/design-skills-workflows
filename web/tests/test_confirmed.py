from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research.confirmed import ROOT, check, take


class Confirmed(unittest.TestCase):
    def setUp(self):
        work = ROOT / 'work'
        self.assertEqual(work.resolve(), work)
        work.mkdir(exist_ok=True)
        temp = TemporaryDirectory(dir=work)
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name).relative_to(ROOT)
        self.a, self.b, self.out = (str(self.base / name)
                                   for name in ("a.md", "b.md", "saved.json"))
        Path(self.a).write_bytes("첫 안에서 마주 본다\r\nfirst\r\n".encode())
        Path(self.b).write_text("둘째 안에서 마주 본다\nsecond\n")

    def test_edit_changes_only_the_reason(self):
        files = [self.a, self.b]
        original = take(self.out, files)
        self.assertEqual(original, check(self.out, reversed(files)))
        saved = Path(self.out).read_bytes()
        a = Path(self.a)
        first = a.read_bytes()
        a.write_bytes(first.replace("마주 본다".encode(), "등을 진다".encode()))
        with self.assertRaises(ValueError):
            check(self.out, files)
        with self.assertRaises(FileExistsError):
            take(self.out, files)
        self.assertEqual(saved, Path(self.out).read_bytes())
        a.write_bytes(first.replace(b'\r\n', b'\n'))
        with self.assertRaises(ValueError):
            check(self.out, files)
        a.write_bytes(first)
        self.assertEqual(check(self.out, files), original)

    def test_preserve_assignment_and_demand_all_responses(self):
        take(self.out, [self.a, self.b])
        for names in ([], [self.a], [self.a, self.a], [self.b, self.a, self.b]):
            with self.assertRaises(ValueError):
                check(self.out, names)
        a, b = Path(self.a), Path(self.b)
        x, y = a.read_bytes(), b.read_bytes()
        a.write_bytes(y)
        b.write_bytes(x)
        with self.assertRaises(ValueError):
            check(self.out, [self.a, self.b])

    def test_only_private_paths_and_nonempty_text(self):
        link = self.base / 'via'
        link.symlink_to("a.md")
        for name in (str(link), str(Path(self.a).resolve()), 'NEXT.md', 'work/../NEXT.md',
                     'work/./a.md', self.out, str(self.base)):
            with self.assertRaises(ValueError):
                take(self.out, [name])
        for value in (b'\xff', b' \t', b'a\0b'):
            Path(self.b).write_bytes(value)
            with self.assertRaises(ValueError):
                take(self.out, [self.a, self.b])
        self.assertFalse(Path(self.out).exists())


if __name__ == '__main__':
    unittest.main()
