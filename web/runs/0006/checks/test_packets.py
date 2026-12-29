"""Check the review kit without opening a real assignment or its replies."""
import json
import tempfile
from pathlib import Path
from unittest import TestCase, main

from finished import first
from note import answers, show
from packets import ROOT, STAGES, WIDTHS, collect, digest, index_pictures, sources, view, write


class PacketTests(TestCase):
    def setUp(self):
        parent = ROOT / 'work' / '0006'
        self.assertEqual(parent.resolve(), parent)
        parent.mkdir(exist_ok=True, parents=True)
        tmp = tempfile.TemporaryDirectory(dir=parent)
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.pics, self.kit = self.root / 'pictures', self.root / 'readers'
        self.pair = self.root / 'pair'
        self.kit.mkdir()
        self.reports = []
        for side,name in [('after','A'), ('before','B')]:
            site = self.pair / name / 'out/x1'
            site.mkdir(parents=True)
            for file in ['index.html','main.js','style.css']:
                (site / file).write_text(file + name)
            folder = self.pair / name / 'views/x1'
            folder.mkdir(parents=True)
            entry = dict(sources=sources(site), pair='x1', side=side, scenes=[])
            self.reports.append(entry)
            for width in WIDTHS:
                for stage in STAGES:
                    key = view(width,stage)
                    image = folder / (key + '.png')
                    image.write_text(key + name)
                    scene = dict(name=key, png=digest(image), files={})
                    entry['scenes'].append(scene)
                    if stage == 'start':
                        continue
                    for case in ['one','two']:
                        file = self.pics / side / 'receipts/x1' / width / (case + '.txt')
                        file.parent.mkdir(exist_ok=True, parents=True)
                        file.write_text(name + width + case, encoding='utf-8-sig')
                        scene['files'][case] = dict(name='같은 이름.txt', bytes=file.stat().st_size, sha256=digest(file))
        write(self.pics / 'visits.json', self.reports)

    def test_visit_answers_belong_to_the_frame_seen_at_that_stage(self):
        rows = []
        for n in range(3):
            name = f'{n+1:03}.png'
            (self.kit/name).write_bytes(bytes([n]))
            rows.append(dict(stage=n if n else -1,name=name))
            rows.append(dict(stage=n,screen=name,answer='답'+str(n)))
        rows.append(dict(complete=True))
        def read(events):
            return first('\n'.join(map(json.dumps,events)),self.kit)
        replies, pictures = read(rows)
        self.assertEqual(replies,['답0','답1','답2'])
        self.assertEqual(len(pictures),3)
        self.assertEqual(pictures['003.png'],digest(self.kit/'003.png'))
        for altered in (rows[:-1],rows[:2]+rows[4:],rows+[rows[-1]],
                        [*rows[:3],dict(rows[3],screen='001.png'),*rows[4:]],
                        [*rows[:2],dict(rows[2],stage=2),*rows[3:]]):
            with self.assertRaises(ValueError):
                read(altered)

    def index(self):
        return index_pictures(self.pics, self.pair, ['x1'])

    def test_check_sources_files_and_frames(self):
        self.assertEqual(len(self.index()), 4)
        for file in [self.pair/'A/out/x1/main.js', self.pair/'B/views/x1/04-1440-use.png',
                     self.pics/'before/receipts/x1/390/two.txt']:
            old = file.read_bytes()
            file.write_bytes(old[::-1])
            with self.assertRaises(ValueError):
                self.index()
            file.write_bytes(old)
        self.assertEqual(len(self.index()), 4)

    def test_each_reader_gets_only_their_material(self):
        common = dict(pair='x1', width='390')
        items = {
            'n01':dict(**common, side='A', case='two'),
            'u01':dict(**common, side='B'),
            'v01':dict(**common, order='BA', panel='use'),
        }
        spec = {'x':dict(stages=[{'mode':'look','question':'첫눈'}],note='수령',use='두 장')}
        jobs = collect(self.pair,self.index(),self.kit,items,spec)
        self.assertEqual(jobs['v01']['goal'], '두 장')
        self.assertEqual([(ROOT/p).read_text() for p in jobs['v01']['sources']], ['03-390-useB','03-390-useA'])
        self.assertEqual((self.kit/'u01/site/main.js').read_text(), 'main.jsB')
        self.assertEqual({p.name for p in (self.kit/'u01').iterdir()}, {'site','plan.json'})
        dest = self.kit/'n01'
        self.assertEqual({p.name for p in dest.iterdir()}, {'note.txt','note.json'})
        folder = dest.relative_to(ROOT).as_posix()
        output = []
        self.assertTrue(show(folder,['oops', 'answer 한 문장'],output.append))
        self.assertEqual(output[:3], ['수령','받은 이름  같은 이름.txt','A390two'])
        result = (dest/'answers.jsonl').read_text()
        self.assertEqual(answers(folder,result), ['한 문장'])
        with self.assertRaises(FileExistsError):
            show(folder,[],output.append)
        with self.assertRaises(ValueError):
            answers(folder,result.replace('수령','다른 문항'))
        (dest/'note.txt').write_text('A390one')
        with self.assertRaises(ValueError):
            answers(folder,result)


if __name__ == '__main__':
    main()
