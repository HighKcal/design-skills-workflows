from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from research.confirmed import ROOT
from research.show import answers, show


class Viewing(unittest.TestCase):
    def setUp(self):
        work = ROOT / 'work'
        self.assertEqual(work.resolve(), work)
        work.mkdir(exist_ok=True)
        folder = TemporaryDirectory(dir=work)
        self.addCleanup(folder.cleanup)
        self.base = str(Path(folder.name).relative_to(ROOT))
        self.path = Path(folder.name)
        self.out = self.path / 'answers.jsonl'
        self.events = []
        self.panels = []
        for n, keys in enumerate(['b', 'ca'], 1):
            files = {}
            for key in keys:
                data = key.encode()
                name = key+'.png'
                (self.path/name).write_bytes(data)
                files[name] = sha256(data).hexdigest()
            self.panels.append(dict(question=str(n), files=files))
        (self.path/'show.json').write_text(json.dumps(self.panels))

    def test_response_is_kept_before_the_next_question(self):
        def ask():
            yield 'answer 처음'
            self.assertIn('처음', self.out.read_text())
            self.assertIn('2. 2', self.events)
            yield 'answer 끝'
        self.assertTrue(show(self.base, ask(), self.events.append))
        self.assertEqual(self.events[-1], '기록 완료')
        self.assertEqual(answers(self.base, self.out.read_text()), ['처음', '끝'])
        with self.assertRaises(FileExistsError):
            show(self.base, [], self.events.append)

    def test_stop_at_first_screen(self):
        self.assertFalse(show(self.base, ['answer ', 'quit'], self.events.append))
        self.assertFalse(self.out.read_text())
        self.assertNotIn('2. 2', self.events)
        self.assertFalse(any(row.endswith('c.png') for row in self.events))
        with self.assertRaises(ValueError):
            answers(self.base, self.out.read_text())

    def test_check_files_and_presentation_order(self):
        self.assertTrue(show(self.base, ['answer 1','answer 2'], self.events.append))
        text = self.out.read_text()
        records = list(map(json.loads, text.splitlines()))
        for part in [records[:2], records[::-1], records[1:]]:
            with self.assertRaises(ValueError):
                answers(self.base, '\n'.join(map(json.dumps,part)))
        records[1]['files'] = dict(reversed(records[1]['files'].items()))
        with self.assertRaises(ValueError):
            answers(self.base, '\n'.join(map(json.dumps,records)))
        (self.path/'c.png').write_bytes(b'x')
        with self.assertRaises(ValueError):
            answers(self.base,text)
