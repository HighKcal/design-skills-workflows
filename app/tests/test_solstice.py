"""Keep a missing browser event distinct from the app's interpretation of a gesture."""
from collections import defaultdict
from io import BytesIO
import unittest

from PIL import Image

from research.cases.solstice import disc, rgb_change, study, trace


def contact(points, *, cancel=False):
    def event(name, p):
        return dict(type=name, trusted=True, id=1, pointer='touch', scroll=[0, 0], x=p[0], y=p[1])

    first, last = points[0], points[-1]
    events = [event('pointerdown', first), event('touchstart', first)]
    events.extend(event('pointermove', p) for p in points[1:])
    ending = 'cancel' if cancel else 'up'
    events.extend([event('pointer'+ending, last), event('touchcancel' if cancel else 'touchend', last)])
    if len(points) == 1:
        events.append(event('click', last))
    observed = dict(start=[0, 0], end=[0, 0], events=events, path=points)
    return dict(request=points, cancel=cancel, observed=observed)


class PaperReplay(unittest.TestCase):
    def test_tap_needs_click_and_no_transient_scroll(self):
        action = contact([[8, 10]])
        self.assertEqual(list(trace(action)), [])
        events = action['observed']['events']
        events.pop()
        self.assertEqual(list(trace(action)), ['click'])
        events[2]['scroll'] = [0, 1]
        events[0]['trusted'] = False
        self.assertEqual(set(trace(action)), {'click', 'scroll', 'untrusted'})

    def test_pointer_path_is_ordered_and_complete(self):
        action = contact([[4, 8], [20, 25], [28, 24], [32, 22]])
        self.assertEqual(list(trace(action)), [])
        events = action['observed']['events']
        events[2], events[3] = events[3], events[2]
        self.assertEqual(list(trace(action)), ['coordinates'])
        events.pop(2)
        self.assertEqual(list(trace(action)), ['pointer'])

    def test_cancel_needs_both_event_families(self):
        action = contact([[6, 15], [6, 24]], cancel=True)
        self.assertEqual(list(trace(action)), [])
        events = action['observed']['events']
        events[-1]['type'] = 'touchend'
        self.assertEqual(list(trace(action)), ['touch'])
        events[-2]['type'] = 'pointerup'
        self.assertEqual(set(trace(action)), {'pointer', 'touch'})

    def test_rgb_counts_a_shared_pixel_once(self):
        def sample(color, size=(4, 5)):
            output = BytesIO()
            image = Image.new('RGB', size)
            image.putpixel((2, 3), color)
            image.save(output, 'PNG')
            return output

        self.assertEqual(rgb_change(sample((1, 0, 2)), sample((3, 8, 2))), (1, 8))
        with self.assertRaises(ValueError):
            rgb_change(sample((0, 0, 0)), sample((0, 0, 0), (3, 4)))

    def test_near_radius_and_shoulder_are_distinct(self):
        out = dict(closed=[{}]*6, gaps=[], openings=[], phase=30, radii=[.34]*6,
                   spacing=[60]*6, centerDrift=[.1, -.25], shoulderRatio=.47)
        values = defaultdict(list)
        self.assertEqual(study(out, 'near', 'first', values), (6, 0, 0))
        self.assertEqual(values['near'], [.34]*6)
        self.assertEqual(values['nearV'], [.47])
        self.assertEqual(values['drift'], [.25])

    def test_canvas_geometry_includes_view_offset(self):
        view = {'size': [360, 760], 'ui': [{'id': 'paper', 'box': [2, 150, 356, 510]}]}
        (x, y), radius = disc('after02', view)
        self.assertEqual(x, 180)
        self.assertAlmostEqual(y, 376.95)
        self.assertAlmostEqual(radius, 155.572)

class PathProjection(unittest.TestCase):
    def test_measured_tip_axis_and_turn(self):
        from research.cases.creases import delivered
        action = contact([[20, 40], [25, 30], [20, 20]])
        action['frame'] = {'tip': [20, 60], 'radius': 50, 'angle': -90, 'turn': 1}
        for (u, v), (a, b) in zip(delivered(action), [(.4, 0), (.6, .1), (.8, 0)], strict=True):
            self.assertAlmostEqual(u, a)
            self.assertAlmostEqual(v, b)
        action['frame']['turn'] = -1
        self.assertAlmostEqual(list(delivered(action))[1][1], -.1)
        action['observed']['events'].pop()
        with self.assertRaises(ValueError):
            list(delivered(action))

    def test_uneven_notches_are_not_rotated_copies(self):
        from math import cos, sin, radians
        from research.cases.creases import projected, overlap

        def point(a, radius):
            return radius*cos(radians(a)), radius*sin(radians(a))

        path = [point(4, 1.04), point(7, .96), point(12, .86), point(15, 1.04)]
        frame, size = ((160, 160), 140), (320, 320)
        rim = projected(path, frame, size, rim=True)
        self.assertEqual(overlap(rim, rim), 1)
        for wrong in ({'reverse': True}, {'rotate': True}):
            other = projected(path, frame, size, rim=True, **wrong)
            self.assertLess(overlap(other, rim), .8)
        for sign in (-1, 1):
            self.assertEqual(rim.getpixel((160+sign*27, 35)), 255)
            self.assertEqual(rim.getpixel((160+sign*14, 35)), 0)
