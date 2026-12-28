"""Secondary controls for chronology and a second tap on the four 0010 apps."""
import argparse
from collections import Counter, defaultdict

from research.cases.solstice import (PIECES, SCREENS, PROBES, check, inspect_frame, local,
                                      read, rgb_change, sheet)


def reverse(root, core):
    for key in PIECES:
        for screen in SCREENS:
            forward = core/(key+'-main')/screen
            backward = root/(key+'-reverse')/screen
            first = check(forward, key)[:8]
            other = check(backward, key)
            order = [0, 1, 2, 3, 4, 5, 6, 7]
            order[0], order[3] = 3, 0
            if [first[i]['request'] for i in order] != [a['request'] for a in other]:
                raise ValueError('Coordinates changed across the two histories')
            def difference(stage):
                return rgb_change(forward/(stage+'.png'), backward/(stage+'.png'))
            a, b = (read(p/'undoing.json') for p in (forward, backward))
            counts = []
            for folder in [forward, backward]:
                for state in ['first', 'two', 'one']:
                    out = inspect_frame(sheet(key, folder/state), 'main', state, PROBES[0], 4)
                    counts.append((out['retained'], len(out['openings'])))
            print(key, screen, 'same text', a['text'] == b['text'], 'closed/open', counts,
                  'before tap RGB', difference('undoing'), 'last unfold RGB', difference('one'),
                  'after undo vs first', rgb_change(backward/'first.png', backward/'one.png'))


def retap(root):
    groups = defaultdict(list)
    for path in sorted(root.glob('*/taps.json')):
        p = read(path)
        key, screen, how, pause = path.parent.name.split('-')
        if (key not in PIECES or screen not in SCREENS or p['how'] != how or
                int(pause) != p['pause'] or p['issues']):
            raise ValueError(path)
        clicks = [e for e in p['events'] if e['type'] == 'click' and e['trusted']]
        if len(clicks) != 3:
            raise ValueError(f'Check delivered taps in {path}')
        middle, last = clicks[-2:]
        positions = [[e['x'], e['y']] for e in (middle, last)]
        if positions != [p['fold'], p['point']]:
            raise ValueError(f'Check positions in {path}')
        if (how in ('same', 'both')) != (p['fold'] == p['point']):
            raise ValueError(f'Check second tap intent in {path}')
        if (how in ('undo', 'both')) != (p['undo'] == p['point']):
            raise ValueError(f'Check second tap intent in {path}')
        delta = last['time'] - middle['time']
        result = (last['id'], p['openAt']['id'], p['undoAt']['disabled'])
        groups[key, how, p['pause']].append((screen, delta, result))
    if not groups:
        raise ValueError('No tap records')
    for (key, how, pause), records in sorted(groups.items()):
        if sorted(rec[0] for rec in records) != sorted(SCREENS):
            raise ValueError(f'Missing or repeated screen for {key}, {how}, {pause}')
        times = [r[1] for r in records]
        print(key, how, pause, f'{min(times):.1f}…{max(times):.1f} ms', dict(Counter(r[2] for r in records)))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('results', type=local)
    cli.add_argument('--reverse-of', type=local)
    args = cli.parse_args()
    if args.reverse_of:
        reverse(args.results, args.reverse_of)
    else:
        retap(args.results)
