"""Independently project delivered pointer paths into the twelve faces in 0010.

Uses the observed screen orientation of these four apps, including the top fold,
without estimating any angle from the cutouts. Report fits to wrong shapes too.
"""
from collections import defaultdict
from math import atan2, cos, floor, hypot, pi, radians, sin
from statistics import mean
import argparse

from PIL import Image, ImageChops, ImageDraw

from research.cases.solstice import PIECES, SCREENS, check, disc, local, read, trace


def delivered(action):
    if list(trace(action)) or action['cancel']:
        raise ValueError('Check interrupted or different input first')
    frame = action['frame']
    tip_x, tip_y = frame['tip']
    angle = radians(frame['angle'])
    radius = frame['radius']
    for e in action['observed']['events']:
        if e['type'] in ('pointerdown', 'pointermove'):
            dx, dy = (e['x']-tip_x)/radius, (e['y']-tip_y)/radius
            yield dx*cos(angle) + dy*sin(angle), frame['turn']*(dy*cos(angle) - dx*sin(angle))


def projected(path, frame, size, *, rim=False, reverse=False, rotate=False):
    """Binary prediction using a supersampled polygon and the reflected crease."""
    if rim:
        polar = [(atan2(y, x), hypot(x, y)) for x, y in path]
        if reverse:
            across = polar[0][0] + polar[-1][0]
            polar = [(across-a, r) for a, r in polar]
        polar = [(polar[0][0], 1.1), *polar, (polar[-1][0], 1.1)]
        path = [(r*cos(a), r*sin(a)) for a, r in polar]
    else:
        path = [(path[0][0], -.001), *path, (path[-1][0], -.001)]
    (x, y), radius = frame
    scale = 4
    art = Image.new('L', (size[0]*scale, size[1]*scale))
    pen = ImageDraw.Draw(art)
    for i in range(6):
        for sign in (1, -1):
            a = i*pi/3
            if rotate and sign == -1:
                a -= pi/6
                sign = 1
            points = [(round((x+radius*(u*sin(a)+sign*v*cos(a)))*scale-.5),
                       round((y+radius*(-u*cos(a)+sign*v*sin(a)))*scale-.5)) for u, v in path]
            pen.polygon(points, 255)
    return art.resize(size, Image.Resampling.BOX).point(lambda p: 255 if p >= 128 else 0)


def overlap(observed, predicted):
    """Intersection over union for two nonempty binary regions."""
    both = ImageChops.darker(observed, predicted).histogram()[255]
    either = ImageChops.lighter(observed, predicted).histogram()[255]
    if not either:
        raise ValueError('Both regions are empty')
    return both/either

def face_samples(frame, image, threshold, state):
    """Widths along two shoulders for all twelve faces, positive across each from its fold."""
    (cx, cy), radius = frame
    pixels = image.load()
    for i in range(6):
        for sign in (1, -1):
            angle = i*pi/3
            dx, dy = sin(angle), -cos(angle)
            ox, oy = sign*cos(angle), sign*sin(angle)

            def missing(u, v):
                x = floor(cx + radius*(u*dx + v*ox))
                y = floor(cy + radius*(u*dy + v*oy))
                return pixels[x, y] < threshold

            def width(u):
                return mean(sum(missing(u+n*.003, j*.002) for j in range(64))*.002
                            for n in range(-2, 3))

            def depth(degrees):
                angles = [radians(degrees+n*.18) for n in range(-2, 3)]
                return mean(sum(missing(r*cos(a), r*sin(a)) for r in
                                (.841+j*.002 for j in range(76)))*.002 for a in angles)
            if state in ('first', 'U'):
                yield (width(.495) + width(.605))/2
            else:
                start = 4 if state == 'two' else 15
                yield depth(start+8.8) - depth(start+2.2)


def per_face(frames, threshold):
    """Consume all directions in the same order for each sample."""
    def measure(state):
        pos, channel = frames[state]
        return list(face_samples(pos, channel, threshold, state))

    delta = [u-v for u, v in zip(measure('U'), measure('first'))]
    sides = [x for step in ('two', 'latest', 'keepsake') for x in measure(step)]
    return delta, sides


def inspect(root, key, screen):
    paths = {}
    frames = {}
    for flow, names in (('main', ('first', 'two', 'one', 'latest', 'keepsake')),
                        ('near', ('first',)), ('U', ('first',))):
        folder = root/f'{key}-{flow}'/screen
        for action in check(folder, key):
            if 'kind' in action:
                paths[action['kind']] = list(delivered(action))
        for name in names:
            pos = disc(key, read(folder/(name+'.json')))
            with Image.open(folder/(name+'.png')) as image:
                frames[name if flow == 'main' else flow] = pos, image.convert('RGB').getchannel('R')
    values = defaultdict(list)

    for state, (pos, red) in frames.items():
        (x, y), radius = pos
        size = red.size

        def circle(r):
            area = Image.new('L', size)
            ImageDraw.Draw(area).ellipse((x-r+.5, y-r+.5, x+r-.5, y+r-.5), 255)
            return area

        inner = circle(.79*radius)
        outer = ImageChops.subtract(circle(radius-2), inner)
        observed = red.point(lambda p: 255 if p < 172 else 0)
        side = state if state in ('near', 'U') else 'V'
        actual = ImageChops.darker(observed, inner)
        values['interior'].append(overlap(actual, projected(paths[side], pos, size)))
        if state in ('first', 'U'):
            other = 'V' if side == 'U' else 'U'
            values['swapVU'].append(overlap(actual, projected(paths[other], pos, size)))
        if state in ('two', 'latest', 'keepsake'):
            use = 'rim' if state == 'two' else 'far'
            other = 'far' if use == 'rim' else 'rim'
            actual = ImageChops.darker(observed, outer)
            for prop, path, inv, turn in [('rim', use, False, False), ('swapPosition', other, False, False),
                                          ('reverse', use, True, False), ('rotate', use, False, True)]:
                expected = projected(paths[path], pos, size, rim=True, reverse=inv, rotate=turn)
                values[prop].append(overlap(actual, ImageChops.darker(expected, outer)))
    for th in (140, 172, 205):
        a, b = per_face(frames, th)
        values[f'U-V{th}'].extend(a)
        values[f'outer{th}'].extend(b)
    return values


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root', type=local)
    args = cli.parse_args()
    for key in PIECES:
        data = defaultdict(list)
        for screen in SCREENS:
            for prop, values in inspect(args.root, key, screen).items():
                data[prop].extend(values)
        print(key, ' '.join(f'{p}[{len(v)}]={min(v):.5f}…{max(v):.5f}' for p, v in data.items()))


if __name__ == '__main__':
    main()
