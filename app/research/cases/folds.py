"""Measurements on a registered paper disc. Report evidence, never infer intent or beauty."""
from dataclasses import dataclass
from math import atan2, ceil, cos, degrees, floor, hypot, isfinite, radians, sin
import re
from statistics import median

from PIL import Image


@dataclass(frozen=True)
class Sheet:
    paper: Image.Image
    center: tuple[float, float]
    radius: float

    def __post_init__(self):
        x, y = self.center
        r = self.radius
        if self.paper.mode != 'L' or not all(map(isfinite, (x, y, r))) or r <= 1:
            raise ValueError("Use an 8-bit paper coverage mask and a measured radius")
        if min(x, y, self.paper.width-x, self.paper.height-y) < r:
            raise ValueError("Check full paper bounds before measurement")

    def sample(self, angle, along, across=0):
        """Bilinear coverage at fractional distances along/across one radius. Pixel centres at i+.5."""
        a = radians(angle)
        x = self.center[0] - .5 + self.radius * (along*cos(a) - across*sin(a))
        y = self.center[1] - .5 + self.radius * (along*sin(a) + across*cos(a))
        i, j = floor(x), floor(y)
        fx, fy = x-i, y-j
        pixels = self.paper.load()

        def at(u, v):
            if 0 <= u < self.paper.width and 0 <= v < self.paper.height:
                return pixels[u, v]
            return 0

        return ((1-fy) * ((1-fx)*at(i,j) + fx*at(i+1,j)) +
                fy * ((1-fx)*at(i,j+1) + fx*at(i+1,j+1))) / 255


def disc_region(sheet, *, margin):
    """Copy a mask with pixels beyond radius + margin cleared, using pixel centres.

    Use only as a diagnostic when the disc was registered independently. Compare
    with the full mask and an uncut view. A bad registration can open a hole.
    """
    if not isfinite(margin) or margin < 0:
        raise ValueError("Choose a finite non-negative margin in pixels")
    x, y = sheet.center
    r = sheet.radius + margin
    w, h = sheet.paper.size
    if r >= hypot(w, h):
        return Sheet(sheet.paper.copy(), sheet.center, sheet.radius)
    out = Image.new("L", (w, h))
    for j in range(max(0, ceil(y-r-.5)), min(h, floor(y+r-.5)+1)):
        dx = max(0, r*r - (j+.5-y)**2)**.5
        lo = max(0, ceil(x-dx-.5))
        hi = min(w, floor(x+dx-.5)+1)
        if lo < hi:
            out.paste(sheet.paper.crop((lo, j, hi, j+1)), (lo, j))
    return Sheet(out, sheet.center, sheet.radius)


def coverage(image, paper, background):
    """Approximate coverage along the line joining two reviewed RGB samples, no luminance assumption."""
    if image.mode not in ('RGB', 'RGBA') or (image.mode == 'RGBA' and image.getextrema()[3] != (255, 255)):
        raise ValueError('Use an opaque screenshot')
    for sample in (paper, background):
        if len(sample) != 3 or any(type(c) is not int or not 0 <= c <= 255 for c in sample):
            raise ValueError('Expected an RGB triplet')
    vector = [p-b for p,b in zip(paper,background)]
    norm = sum(c*c for c in vector)
    if not norm:
        raise ValueError('Coincident paper and background samples')
    coefficients = [255*c/norm for c in vector]
    offset = -sum(b*c for b,c in zip(background,coefficients))
    return image.convert('RGB').convert('L', (*coefficients, offset))


def _components(mask, threshold, adjacent, *, fill=None):
    """Join runs of negative space. Index 0 represents everything connected to the frame."""
    if adjacent not in (4,8):
        raise ValueError("Expected 4 or 8 adjacent pixels")
    extra = int(adjacent == 8)
    width, height = mask.size
    data = mask.point([int(n >= threshold) for n in range(256)]).tobytes()
    parent, spans, previous = [0], [], []

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for y in range(height):
        row, first = [], 0
        for run in re.finditer(b'\x00+', data[y*width:(y+1)*width]):
            left, right = run.span()
            index = len(parent)
            edge = left == 0 or right == width or y in (0,height-1)
            parent.append(0 if edge else index)
            # Exclusive right endpoints. Touching only at a corner counts with 8 neighbours.
            while first < len(previous) and previous[first][1]+extra <= left:
                first += 1
            k = first
            while k < len(previous) and previous[k][0] < right+extra:
                a, b = root(index), root(previous[k][2])
                parent[max(a,b)] = min(a,b)
                k += 1
            row.append((left,right,index))
            spans.append((left,right,y,index))
        previous = row
    groups = {}
    for left,right,y,index in spans:
        component = root(index)
        if component:
            if fill is not None:
                fill.paste(255, (left, y, right, y+1))
            group = groups.setdefault(component, [0,0.,0.])
            length = right-left
            group[0] += length
            group[1] += length*(left+right)/2
            group[2] += length*(y+.5)
    return list(groups.values())


def _separate(sheet, threshold, adjacent, fill=False):
    if not 0 < threshold < 1:
        raise ValueError('Threshold must be strictly between 0 and 1')
    x, y = sheet.center
    r = sheet.radius
    # Limit outside clutter to a two-pixel margin around the disc's bounding box.
    bounds = (floor(x-r)-2, floor(y-r)-2, ceil(x+r)+2, ceil(y+r)+2)
    area = sheet.paper.crop(bounds)
    features = []
    filled = area.copy() if fill else None
    for count, sx, sy in _components(area, 255*threshold, adjacent, fill=filled):
        dx = sx/count + bounds[0] - x
        dy = sy/count + bounds[1] - y
        features.append(dict(area=count, radius=hypot(dx,dy)/r, angle=degrees(atan2(dy,dx)) % 360))
    exterior = Sheet(filled, (x-bounds[0], y-bounds[1]), r) if fill else None
    return sorted(features, key=lambda v: v['angle']), exterior


def holes(sheet, threshold=.5, adjacent=4):
    """All enclosed background components. Inspect small ones before filtering."""
    return _separate(sheet, threshold, adjacent)[0]


def intervals(sheet, radius=.96, threshold=.5, steps=720):
    """Gaps on one interior circle. They are not necessarily open to the outside."""
    if not (0 < threshold < 1 and 0 < radius < 1 and type(steps) is int and steps >= 2):
        raise ValueError('Check ring parameters')
    pitch = 360/steps
    on = [sheet.sample(i*pitch, radius) < threshold for i in range(steps)]
    if all(on):
        return [dict(angle=None, width=360)]
    gaps = []
    for i, value in enumerate(on):
        if not value or on[i-1]:
            continue
        n = 1
        while on[(i+n) % steps]:
            n += 1
        gaps.append(dict(angle=((i+(n-1)/2)*pitch) % 360, width=n*pitch))
    return sorted(gaps, key=lambda v: v['angle'])


def profile(sheet, *, center=.55, half=.105, notch=9.5, span=5.5,
            threshold=.5, adjacent=4, ring=.96, min_area=0):
    """Cross-sections for a particular experiment with one radial and one arc cut.

    A common rotation is estimated only from the six holes. Off-axis cuts must
    be registered against these axes, never by rotating each band independently.
    """
    if not (0 < center-half < center+half < .80 and 0 < notch-span < notch+span < 30 and min_area >= 0):
        raise ValueError('Separate the radial and rim profiles')
    closed, filled = _separate(sheet, threshold, adjacent, fill=True)
    main = [row for row in closed if row['area'] >= min_area]
    rim = intervals(sheet, ring, threshold)
    out = dict(closed=closed, retained=len(main), gaps=rim,
               openings=intervals(filled, ring, threshold))
    if len(main) != 6:
        return out

    # Compare the unweighted centre of the six cuts to an independent
    # registration. Never move a disc to force its holes into alignment.
    out['centerDrift'] = [sheet.radius * sum(h['radius']*f(radians(h['angle']))
                                              for h in main)/6 for f in (cos, sin)]
    angles = [radians(6*h['angle']) for h in main]
    sx, sy = sum(map(cos,angles)), sum(map(sin,angles))
    if hypot(sx,sy) < 1e-6:
        return out
    phi = degrees(atan2(sy,sx))/6 % 60

    def relative(angle):
        return (angle-phi+30) % 60-30

    out['phase'] = phi
    out['spacing'] = [(main[(i+1)%6]['angle']-h['angle']) % 360 for i,h in enumerate(main)]
    out['radii'] = [h['radius'] for h in main]
    out['offsets'] = [relative(gap['angle']) for gap in rim if gap['angle'] is not None]
    # Integrate across up to .13R on either side of each fold. For rim cuts
    # measure the missing fraction of a radius from .82R to R.
    n = max(16,ceil(sheet.radius*.36))
    fractions = [(i+.5)/n for i in range(n)]
    widths, differences = [], []
    for j in range(6):
        axis = phi + j*60
        for sign in (-1,1):
            row = []
            for t in (-.55,-.30,0,.30,.55):
                part = sum(1-sheet.sample(axis, center+t*half, sign*.13*f) for f in fractions)
                row.append(.13*part/n)
            widths.append(row)
            depths = []
            for t in (-.5,.5):
                angle = axis + sign*(notch+t*span)
                part = sum(1-sheet.sample(angle,1-.18*f) for f in fractions)
                depths.append(.18*part/n)
            differences.append(depths[1]-depths[0])
    out.update(widths=widths, outerDifferences=differences)
    if min(row[2] for row in widths) > 0:
        out['shoulderRatio'] = median((row[0]+row[4])/(2*row[2]) for row in widths)
        out['bend'] = median((row[3]-row[1])/row[2] for row in widths)
    return out
