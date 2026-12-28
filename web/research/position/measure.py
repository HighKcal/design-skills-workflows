"""Compute the signed preference contrasts and compare physical choices in each cell."""
from collections import Counter, defaultdict
from fractions import Fraction
from itertools import product
from .design import ORDERS, schedule, verify

CODES = ('first', 'second', 'tie', 'weak', 'unknown')
SIGNS = dict(zip(CODES, (1, -1, 0, 0, None), strict=True))


def signed(code, weight):
    if code not in CODES:
        raise ValueError(code)
    return None if code == 'unknown' else weight * SIGNS[code]


def span(values):
    """Possible numerators with a fixed denominator. An unknown can have either sign."""
    if not values:
        raise ValueError("empty group")
    missing = values.count(None)
    known = sum(v for v in values if v is not None)
    return known - missing, known + missing, len(values)


def margins(rows):
    """Each row is an assigned Task and the judgment in display coordinates."""
    rows = tuple(rows)
    counts = Counter(code for task, code in rows)
    g = {value: [signed(code, 1) for task, code in rows if task.aligned == value]
         for value in [True, False]}
    if len(g[True]) != len(g[False]):
        raise ValueError("expected equal assignment counts")
    return dict(display=span([signed(code, 1) for task, code in rows]),
                account=span([signed(code, 1 if task.aligned else -1) for task, code in rows]),
                same=span(g[True]), opposite=span(g[False]), responses=dict(counts))


def pick(display, code):
    if display not in ORDERS or code not in CODES:
        raise ValueError("invalid order or choice")
    return display[CODES.index(code)] if code in CODES[:2] else code


def movement(first, second):
    """A is earlier in the varied factor in 'first', later in 'second'."""
    if 'unknown' in (first,second):
        return 'unknown'
    if first not in ('A','B') or second not in ('A','B'):
        return 'neither' if first not in ('A','B') and second not in ('A','B') else 'one'
    if first == second:
        return 'stable'
    return 'earlier' if first == 'A' else 'later'


def match(rows):
    """Hold the other order fixed in absolute site coordinates."""
    cells = defaultdict(dict)
    for task, code in rows:
        key = task.display, task.account
        if key in cells[task.cell]:
            raise ValueError("duplicate condition")
        cells[task.cell][key] = pick(task.display, code)
    changes = dict(display=Counter(), account=Counter())
    patterns = {}
    for cell, choices in cells.items():
        if set(choices) != set(product(ORDERS, repeat=2)):
            raise ValueError("incomplete cell")
        for order in ORDERS:
            changes['display'][movement(choices['AB',order], choices['BA',order])] += 1
            changes['account'][movement(choices[order,'AB'], choices[order,'BA'])] += 1
        series = [choices[key] for key in product(ORDERS, repeat=2)]
        patterns[' '.join(map(str,cell))] = series
    return dict(pairs=changes, cells=patterns)


def compatible(tasks, codes):
    verify(tasks)
    if set(tasks) != set(codes) or not set(codes.values()).issubset(CODES):
        raise ValueError("missing or malformed ballot")
    return [(t,codes[k]) for k,t in tasks.items()]


def diagnostic(tasks, codes):
    rows = compatible(tasks,codes)
    info = dict(all=margins(rows), **match(rows))
    for field in ('panel','width','pair','wave'):
        group = {}
        for level in sorted({getattr(t,field) for t,_ in rows}):
            subset = [(t,c) for t,c in rows if getattr(t,field)==level]
            group[level]=margins(subset)
            if field!='wave':
                group[level]['pairs']=match(subset)['pairs']
        info[field]=group
    info['omit']={pair:margins((t,c) for t,c in rows if t.pair!=pair) for pair in info['pair']}
    return info


def randomization(draw, codes):
    """Exact conditional comparison for the assigned paragraph order, not the image order."""
    fixed = schedule(draw)
    compatible(fixed,codes)
    if 'unknown' in codes.values():
        return None
    outcomes = []
    for i in range(256):
        tasks = schedule(i)
        if any(fixed[k].cell != row.cell or fixed[k].display != row.display for k,row in tasks.items()):
            raise ValueError("only paragraph instructions may change")
        result = sum(signed(codes[k], 1 if row.aligned else -1) for k,row in tasks.items())
        outcomes.append(result)
    n = sum(abs(r)>=abs(outcomes[draw]) for r in outcomes)
    return dict(observed=outcomes[draw], extreme=n, total=len(outcomes),
                ratio=str(Fraction(n,len(outcomes))), histogram=dict(Counter(outcomes)))
