"""Read unmodified screenshots and input traces of the four paper apps in 0010."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from math import dist
from pathlib import Path

from PIL import Image, ImageChops

from research.cases.folds import Sheet, coverage, disc_region, profile

PIECES = ('before01', 'before02', 'after01', 'after02')
SCREENS = ('chromium360', 'chromium430', 'webkit360', 'webkit430')
# Keep the default, connectivity, segmentation and centre checks separate.
PROBES = ((.5, 4, 0), (.35, 4, 0), (.65, 4, 0), (.5, 8, 0), (.5, 4, .5), (.5, 4, -.5))
STATES = ('first', 'two', 'one', 'latest', 'keepsake')


def disc(key, view):
    """Register against the actually displayed canvas or the page geometry, never the holes."""
    w, h = view['size']
    if key == 'before01':
        return (w/2, .339*h), min(.431*w, .211*h)
    if key == 'after01':
        (x, y, width, height), = [el['box'] for el in view['ui'] if el['id'] == 'flower']
        if abs(width-height) >= .02:
            raise ValueError('Check displayed flower proportions')
        return (x+width/2, y+height/2), width*559/1120
    if key == 'before02':
        u = min(w/360, h/760)
        return (w/2, h/2-112*u), min(w/2-18*u, 177*u)
    if key == 'after02':
        (x, y, width, height), = [el['box'] for el in view['ui'] if el['id'] == 'paper']
        return (x+width/2, y+.445*height), min(.437*width, .425*height)
    raise ValueError(key)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def sheet(key, path):
    view = read(path.with_suffix('.json'))
    with Image.open(path.with_suffix('.png')) as frame:
        if list(frame.size) != view['size']:
            raise ValueError('Check page size and scroll')
        center, radius = disc(key, view)
        paper = coverage(frame, (248, 238, 215), (28, 50, 76))
    return Sheet(paper, center, radius)


def rgb_change(a, b):
    """Count changed pixels and maximum change on any RGB channel."""
    with Image.open(a) as first, Image.open(b) as second:
        if first.size != second.size:
            raise ValueError('Incompatible image sizes')
        r, g, blue = ImageChops.difference(first.convert('RGB'), second.convert('RGB')).split()
        contrast = ImageChops.lighter(ImageChops.lighter(r, g), blue)
        return contrast.width*contrast.height - contrast.histogram()[0], contrast.getextrema()[1]


def trace(action):
    """Report discrepancies, including suppressed clicks. This does not decide if a cut was accepted."""
    packet, request = action['observed'], action['request']
    events = packet['events']
    cancel = action['cancel']
    endpoint = 'pointercancel' if cancel else 'pointerup'
    finger = [e for e in events if e['type'] in ('pointerdown', 'pointermove', 'pointerup', 'pointercancel')]
    kinds = [e['type'] for e in finger]
    if packet['path'] != request or not request:
        yield 'request'
    if not all(e['trusted'] for e in events):
        yield 'untrusted'
    if (packet['start'] != [0, 0] or packet['end'] != [0, 0] or
            any(e['type'] == 'scroll' or e['scroll'] != [0, 0] for e in events)):
        yield 'scroll'
    if (kinds != ['pointerdown'] + ['pointermove']*(len(request)-1) + [endpoint] or
            len({e['id'] for e in finger}) != 1 or any(e['pointer'] != 'touch' for e in finger)):
        yield 'pointer'
    else:
        # An engine can send no coordinates on pointercancel.
        points = finger[:-1] if cancel else finger
        wanted = request if cancel else request + request[-1:]
        if any(dist((e['x'], e['y']), p) > .01 for e, p in zip(points, wanted)):
            yield 'coordinates'
    if [e['type'] for e in events if e['type'] in ('touchstart', 'touchend', 'touchcancel')] != [
            'touchstart', 'touchcancel' if cancel else 'touchend']:
        yield 'touch'
    if len(request) == 1 and sum(e['type'] == 'click' for e in events) != 1:
        yield 'click'


def check(folder, key):
    record = read(folder/'record.json')
    source = Path('runs/0010')/key[:-2]/'out'/key[-2:]/'index.html'
    if sha256(source.read_bytes()).hexdigest() != record['sha256'] or record['issues']:
        raise ValueError(f'{folder} source or page errors')
    if folder.name != record['engine'] + str(record['width']):
        raise ValueError(f'{folder} mismatch')
    for action in record['actions']:
        for issue in trace(action):
            print('input', folder, action['name'], issue)
    return record['actions']


def inspect_frame(item, flow, state, probe, margin):
    threshold, adjacent, offset = probe
    x, y = item.center
    cur = Sheet(item.paper, (x+offset, y-offset), item.radius)
    if margin is not None:
        cur = disc_region(cur, margin=margin)
    return profile(cur, center=.34 if flow == 'near' else .55,
                   notch=20.5 if state in ('latest', 'keepsake') else 9.5,
                   threshold=threshold, adjacent=adjacent)


def study(out, flow, state, values):
    """Return the observed counts and collect all signed shoulder checks, even negative ones."""
    observed = (len(out['closed']), len(out['gaps']), len(out['openings']))
    if 'phase' in out:
        near = flow == 'near'
        values['near' if near else 'radius'].extend(out['radii'])
        values['spacing'].extend(out['spacing'])
        values['drift'].append(max(map(abs, out['centerDrift'])))
        if 'shoulderRatio' in out:
            shape = {'main': 'V', 'near': 'nearV', 'U': 'U'}[flow]
            values[shape].append(out['shoulderRatio'])
        if state in ('two', 'latest', 'keepsake'):
            values['rim' if state == 'two' else 'far'].extend(map(abs, out['offsets']))
            values['outer'].extend(out['outerDifferences'])
    return observed


def series(root, key, *, probes, margin):
    counts = Counter()
    values = defaultdict(list)
    for screen in SCREENS:
        for flow, states in (('main', STATES), ('near', ('first',)), ('U', ('first',))):
            folder = root/f'{key}-{flow}'/screen
            actions = check(folder, key)
            if flow == 'main':
                print(screen, 'inputs', len(actions), 'undo RGB',
                      rgb_change(folder/'first.png', folder/'one.png'))
            for state in states:
                item = sheet(key, folder/state)
                for probe in probes:
                    out = inspect_frame(item, flow, state, probe, margin)
                    observed = study(out, flow, state, values)
                    counts[observed] += 1
                    with_rim = state in ('two', 'latest', 'keepsake')
                    if observed != ((6, 12, 12) if with_rim else (6, 0, 0)) or 'shoulderRatio' not in out:
                        print('inspect', screen, flow, state, probe, observed,
                              [(c['area'], round(c['radius'], 3)) for c in out['closed']])
    print(key, 'counts', dict(counts))
    print(' '.join(f'{k}={min(v):.4f}…{max(v):.4f}' for k, v in values.items()))


def extras(root, key, *, margin):
    first = 0 if key == 'before02' else 5
    flows = ['invalid', 'cancel']
    if key == 'after02':
        flows.append('blank')
    flows.extend(f'{flow}-{pad}' for flow in ('edge', 'arc') for pad in (0, 5, -2, 17) if pad != first)
    for flow in flows:
        counts = Counter()
        for screen in SCREENS:
            folder = root/f'{key}-{flow}'/screen
            actions = check(folder, key)
            last = actions[-1]
            if 'click' in trace(last):
                counts['missing click'] += 1
                continue
            out = inspect_frame(sheet(key, folder/last['name']), flow, last['name'], PROBES[0], margin)
            counts[(out['retained'], len(out['gaps']), len(out['openings']))] += 1
        print(key, flow, dict(counts))


def predictions(root, key, reference):
    count = 0
    for folder in sorted(root.glob(key+'-predict-*/chromium360')):
        actions = check(folder, key)
        base = reference/(key+'-main')/'chromium360'
        check(base, key)
        count += 1
        point = actions[-1]['request'][0]
        if (actions[-1]['name'] != 'predicted' or len(actions[-1]['request']) != 1 or
                folder.parent.name != f'{key}-predict-{point[0]}-{point[1]}'):
            raise ValueError('Check predicted point and trail')
        print(key, point, 'before RGB', rgb_change(folder/'predicted-before.png', base/'undoing.png'),
              'after RGB', rgb_change(folder/'predicted.png', base/'undone.png'))
    return count


def local(path):
    value = Path(path).absolute()
    if Path.cwd()/'.local' not in value.parents or value.resolve() != value or not value.is_dir():
        raise ValueError('Use an existing results folder below app/.local/')
    return value


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root', type=local)
    cli.add_argument('--piece', choices=PIECES)
    cli.add_argument('--margin', type=float, help='Second reading only, measured in pixels')
    cli.add_argument('--vary', action='store_true')
    modes = cli.add_mutually_exclusive_group()
    modes.add_argument('--extra', action='store_true')
    modes.add_argument('--compare', type=local, help='Core reference for first taps')
    args = cli.parse_args()
    if args.vary and (args.extra or args.compare):
        cli.error('Use --vary for core only')
    if args.compare and args.margin is not None:
        cli.error('Predicted tap checks always use full RGB')
    count = 0
    for piece in [args.piece] if args.piece else PIECES:
        if args.extra:
            extras(args.root, piece, margin=args.margin)
        elif args.compare:
            count += predictions(args.root, piece, args.compare)
        else:
            series(args.root, piece, probes=PROBES if args.vary else PROBES[:1], margin=args.margin)
    if args.compare and not count:
        cli.error('No predicted points found')


if __name__ == '__main__':
    main()
