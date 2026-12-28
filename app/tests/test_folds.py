"""Calibrate observations on artificial masks before reading any submitted app."""
import math
import random
import unittest
from PIL import Image, ImageDraw

from research.cases.folds import Sheet, _components, coverage, disc_region, holes, intervals, profile


def specimen(*, angle=17, radius=144, center=.55, outward=9.5, shape='V',
             depth=.09, bridge=0, flipped=(), rotate=False, shift=(.2, -.35)):
    # Form one polygon for the reflected hole. Separately cut a notch on each side.
    n, scale = 2*radius+12, 4
    x, y = n/2+shift[0], n/2+shift[1]
    art = Image.new('L', (scale*n, scale*n))
    pen = ImageDraw.Draw(art)
    pen.ellipse(tuple(scale*a for a in (x-radius,y-radius,x+radius,y+radius)),255)

    def point(a, u, v=0):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        return scale*(x+radius*(u*c-v*s)), scale*(y+radius*(u*s+v*c))

    def height(t):
        if shape in ('left','right'):
            amount = .12*max(0,1-abs(abs(t)-.30)/.15)
            return 1-abs(t)+(amount if (t>0)==(shape=='right') else -amount)
        return 1-abs(t)**{'V':1, 'U':2, 'softV':1.12}[shape]

    steps = [i/40 for i in range(-40,41)]
    for k in range(6):
        a = angle + k*60
        pen.polygon([point(a,center+.105*t,s*depth*height(t)) for s in (1,-1)
                     for t in (steps if s==1 else reversed(steps))],0)
        for j, sign in enumerate((-1,1)):
            axis = a + sign*outward
            if rotate:
                axis = a + outward + 30*j
            direction = -sign if 2*k+j in flipped else sign
            def rim(t, d):
                return point(axis+direction*t*5.5,1-d-bridge/radius)
            pen.polygon([rim(t,.1*(1-t*t)*(1+.6*t)) for t in steps] +
                        [rim(t,.0 if bridge else -.04) for t in reversed(steps)],0)
    return Sheet(art.resize((n,n),Image.Resampling.LANCZOS), (x,y), radius)


def reference(mask, conn):
    """Slow direct flood fill, with no scanline runs or shared component labelling."""
    w, h = mask.size
    pending = {(x,y) for y in range(h) for x in range(w) if mask.getpixel((x,y)) < 128}
    kept = []
    while pending:
        group = [pending.pop()]
        for x,y in group:
            for dx in (-1,0,1):
                for dy in (-1,0,1):
                    if conn==4 and dx*dy:
                        continue
                    other = x+dx,y+dy
                    if other in pending:
                        pending.remove(other)
                        group.append(other)
        if all(0<x<w-1 and 0<y<h-1 for x,y in group):
            kept.append([len(group),sum(x+.5 for x,y in group),sum(y+.5 for x,y in group)])
    return sorted(kept)


class DiscRegion(unittest.TestCase):
    def test_background_decoration_and_paper_pinhole(self):
        mask = Image.new('L', (91, 91))
        draw = ImageDraw.Draw(mask)
        draw.ellipse((10, 10, 80, 80), fill=255)
        draw.rectangle((11, 11, 15, 15), fill=255)
        for p in ((13, 13), (45, 11)):
            mask.putpixel(p, 0)
        sheet = Sheet(mask, (45.5, 45.5), 35)
        for adjacent in (4, 8):
            raw = holes(sheet, adjacent=adjacent)
            self.assertEqual([h["area"] for h in raw], [1, 1])
            region = disc_region(sheet, margin=4)
            self.assertEqual(holes(region, adjacent=adjacent), [h for h in raw if h["radius"] < 1])
            self.assertEqual(mask.getpixel((11, 11)), 255)
            self.assertEqual(region.paper.getpixel((11, 11)), 0)

    def test_fractional_centre_and_exact_boundary(self):
        for center in ((9.5, 8.5), (8.25, 8.125), (6, 6)):
            sheet = Sheet(Image.new('L', (21, 18), 199), center, 6)
            for margin in (0, .75, 1, 45):
                area = disc_region(sheet, margin=margin)
                self.assertIsNot(area.paper, sheet.paper)
                for j in range(18):
                    for i in range(21):
                        keep = math.dist((i+.5, j+.5), center) <= 6+margin
                        self.assertEqual(area.paper.getpixel((i, j)), 199 if keep else 0)
        for bad in (-.1, math.nan, math.inf):
            with self.assertRaises(ValueError):
                disc_region(sheet, margin=bad)

    def test_enclosed_rim_holes_and_reflections_survive(self):
        for settings in ({}, {"bridge": 2.5}, {"flipped": (0,)}):
            sheet = specimen(**settings)
            self.assertEqual(profile(sheet), profile(disc_region(sheet, margin=3)))


class FoldControls(unittest.TestCase):
    def test_components_match_flood_fill(self):
        rng = random.Random(9)
        for i in range(612):
            if i < 512:
                mask = Image.new('L',(3,3))
                mask.putdata([255*((i>>j)&1) for j in range(9)])
            else:
                mask = Image.frombytes('L',(13,9),rng.randbytes(13*9))
            for adjacent in (4,8):
                self.assertEqual(sorted(_components(mask,128,adjacent)), reference(mask,adjacent))

    def test_palette_reversal_and_chroma(self):
        s = specimen()
        palettes = [((242,227,197),(14,35,63)), ((14,35,63),(242,227,197)),
                    ((20,105,19),(188,19,19))]
        for fg,bg in palettes:
            art = Image.composite(Image.new('RGB',s.paper.size,fg), Image.new('RGB',s.paper.size,bg), s.paper)
            seen = coverage(art,fg,bg)
            self.assertEqual(seen.getpixel((0,0)),0)
            self.assertEqual(seen.getpixel((s.paper.width//2,s.paper.height//2)),255)
            result = profile(Sheet(seen,s.center,s.radius))
            self.assertEqual((result['retained'],len(result['gaps'])),(6,12))

    def test_near_inner_cut_and_global_rotation(self):
        for angle, radius, center in [(17,144,.55),(-9.5,184,.34),(31.8,132,.55),(61,117,.34)]:
            s = specimen(angle=angle,radius=radius,center=center)
            for conn, level in [(4,.42),(8,.58)]:
                out = profile(s,center=center,threshold=level,adjacent=conn)
                self.assertEqual((out['retained'],len(out['gaps'])),(6,12))
                self.assertLess(max(abs(r-center) for r in out['radii']),.006)
                self.assertLess(max(abs(a-60) for a in out['spacing']),.4)
                self.assertLess(max(abs(abs(a)-9.5) for a in out['offsets']),1.4)
                self.assertGreater(min(out['outerDifferences']),.015)

    def test_notch_stops_short_of_edge(self):
        for distance,count in [(0,6),(2.5,18)]:
            s = specimen(bridge=distance)
            self.assertEqual(len(intervals(s)),12)
            for links in (4,8):
                result = profile(s,adjacent=links)
                self.assertEqual(result['retained'],count)
                self.assertEqual('phase' in result, count==6)
                self.assertEqual(len(result['openings']),12 if count==6 else 0)

    def test_evenly_spaced_and_wrong_axis(self):
        valid, opposite, rotations = (profile(s) for s in
                                     (specimen(),specimen(outward=20.5),specimen(rotate=True)))
        def short_long(out):
            angles = [gap['angle'] for gap in out['gaps']]
            gaps = [(b-a)%360 for a,b in zip(angles,angles[1:]+angles[:1])]
            return min(gaps),max(gaps)
        for obs in (valid, opposite):
            short, wide = short_long(obs)
            self.assertTrue(15 < short < 22 and 38 < wide < 45)
        self.assertTrue(all(abs(a)>18 for a in opposite['offsets']))
        self.assertTrue(all(abs(a)<12 for a in valid['offsets']))
        self.assertGreater(short_long(rotations)[0],28)

    def test_single_mirror_error(self):
        for wrong in [(),(9,),tuple(range(0,12,2)),tuple(range(12))]:
            result = profile(specimen(flipped=wrong))
            self.assertEqual(len(result['gaps']),12)
            self.assertEqual([i for i,d in enumerate(result['outerDifferences']) if d < 0],list(wrong))

    def test_registration_is_not_optional(self):
        s = specimen()
        x, y = s.center
        original = s.paper.tobytes()
        for dx in (0,1,3):
            obs = profile(Sheet(s.paper, (x+dx,y), s.radius))
            self.assertEqual((obs['retained'],len(obs['openings'])), (6,12))
            self.assertAlmostEqual(obs['centerDrift'][0], -dx, delta=.25)
            self.assertAlmostEqual(obs['centerDrift'][1], 0, delta=.25)
            self.assertEqual(min(obs['outerDifferences']) < 0, dx==3)
        self.assertEqual(s.paper.tobytes(), original)

    def test_small_components_are_reported(self):
        s = specimen()
        s.paper.putpixel(tuple(map(int, s.center)),0)
        unfiltered = profile(s)
        filtered = profile(s, min_area=.001*s.radius**2)
        self.assertEqual(len(unfiltered['closed']),7)
        self.assertNotIn('phase',unfiltered)
        self.assertEqual(filtered['closed'],unfiltered['closed'])
        self.assertEqual(min(part['area'] for part in filtered['closed']),1)
        self.assertEqual(filtered['retained'],6)
        self.assertEqual(len(filtered['openings']),12)

    def test_the_interior_carries_the_difference(self):
        sharp,soft,rounder = (profile(specimen(shape=shape))['shoulderRatio'] for shape in ('V','softV','U'))
        self.assertLess(abs(sharp-soft),.08)
        self.assertGreater(rounder-sharp,.17)
        a,b = [profile(specimen(shape=shape)) for shape in ('left','right')]
        self.assertLess(abs(a['shoulderRatio']-b['shoulderRatio']),.04)
        self.assertGreater(b['bend']-a['bend'],.25)

    def test_unusable_inputs_and_empty_circle(self):
        s = specimen()
        with self.assertRaises(ValueError):
            Sheet(s.paper,(30,30),s.radius)
        with self.assertRaises(ValueError):
            coverage(s.paper.convert('RGB'),(1,1,1),(1,1,1))
        with self.assertRaises(ValueError):
            coverage(Image.new('RGBA',(3,3)),(1,1,1),(255,255,255))
        with self.assertRaises(ValueError):
            holes(s,adjacent=7)
        with self.assertRaises(ValueError):
            intervals(s,steps=0)
        with self.assertRaises(ValueError):
            profile(s,notch=29)
        empty = Sheet(Image.new('L',(32,32)),(16,16),16)
        self.assertEqual(intervals(empty),[{'angle':None,'width':360}])
        self.assertEqual(holes(empty),[])


if __name__ == '__main__':
    unittest.main()
