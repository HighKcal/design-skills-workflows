"""Browser control for measurements only. No product, preference or app-supplied correctness flags."""
from base64 import b64decode
from io import BytesIO
import json
from pathlib import Path
from statistics import mean
from subprocess import Popen, PIPE
import unittest

from PIL import Image
from research.cases.folds import Sheet, coverage, profile


def measure(row):
    with Image.open(BytesIO(b64decode(row['png'], validate=True))) as image:
        mask = coverage(image, row['fg'], row['bg'])
    sheet = Sheet(mask, (row['cx'],row['cy']), row['r'])
    # Keep raw counts. In these controls a designed hole is >300 px at R=168.
    # Sweep the segmentation and connectivity before interpreting isolated pixels.
    minimum = .001 * sheet.radius**2
    observed = profile(sheet, min_area=minimum)
    observed['sweep'] = []
    for threshold in (.38,.5,.62):
        for links in (4,8):
            result = profile(sheet, threshold=threshold, adjacent=links, min_area=minimum)
            sizes = sorted(p['area'] for p in result['closed'])
            observed['sweep'].append((threshold, links, sizes, len(result['openings'])))
    observed['minimum'] = minimum
    return observed


class CheckDiscs(unittest.TestCase):
    def test_paths_in_two_engines(self):
        cases = {}
        versions = set()
        with Popen(['node', str(Path(__file__).with_suffix('.mjs'))],stdout=PIPE) as task:
            for line in task.stdout:
                row = json.loads(line)
                versions.add((row['engine'], row['version']))
                key = row['engine'], row['width'], row['renderer'], tuple(row['fg'])
                batch = cases.setdefault(key,{})
                self.assertNotIn(row['mode'],batch)
                batch[row['mode']] = measure(row)
            self.assertEqual(task.wait(),0)
        self.assertEqual({name for name, _ in versions}, {'chromium','webkit'})
        self.assertEqual(len(cases),24)
        stats, residuals = [], []
        for key, group in cases.items():
            with self.subTest(key=key):
                self.assertEqual(set(group), {'clear','V','U','one','rotate','bridge'})
                self.assertEqual(group['clear']['retained'],0)
                self.assertEqual(group['clear']['gaps'],[])
                for mode, result in group.items():
                    target = {'clear':0,'bridge':18}.get(mode,6)
                    for threshold, links, sizes, openings in result['sweep']:
                        self.assertEqual(openings,0 if mode in ('clear','bridge') else 12)
                        count = sum(size >= result['minimum'] for size in sizes)
                        self.assertEqual(count,target,(mode, threshold, links, sizes))
                        if len(sizes) != count:
                            residuals.append((key,mode,threshold,links,sizes[:len(sizes)-count]))
                    self.assertEqual(len(result['openings']),0 if mode in ('clear','bridge') else 12)
                    if mode != 'clear':
                        self.assertEqual(len(result['gaps']),12)
                        self.assertEqual(result['retained'],18 if mode=='bridge' else 6)
                correct, flipped = [group[name]['outerDifferences'] for name in ('V','one')]
                self.assertEqual(sum(v<0 for v in flipped),1)
                self.assertGreater(min(correct),.02)
                self.assertGreater(mean(map(abs,group['rotate']['offsets'])),14)
                ratio = group['U']['shoulderRatio']-group['V']['shoulderRatio']
                self.assertGreater(ratio,.1)
                stats.append((min(correct),min(flipped),ratio))
        self.assertEqual(len(stats),24)
        print(sorted(versions), len(cases), 'groups, six renders each')
        print('Extra small components (group, image, threshold, neighbours, areas):')
        for sample in residuals:
            print(*sample)
        for name, values in zip(('correct','one flipped','U-V'),zip(*stats)):
            print(name, round(min(values),5),round(max(values),5))


if __name__ == '__main__':
    unittest.main()
