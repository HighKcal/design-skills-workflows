"""Independent checks for aligned samples, contiguous groups and saved coordinates."""
from collections import Counter
from itertools import groupby
from math import isfinite

from lab import check


def crossing_ranges(previous, current, limit):
    """Each pair is an aligned measurement. The endpoints are one-based and inclusive."""
    check(len(previous) == len(current) > 0, "Need paired non-empty series")
    for value in [limit, *previous, *current]:
        check(type(value) in (float, int) and isfinite(value), "Expected a finite measurement")
    hits = (a <= limit < b for a, b in zip(previous, current))
    answer = []
    for over, items in groupby(enumerate(hits, 1), key=lambda row: row[1]):
        if over:
            seconds = [i for i, _ in items]
            answer.append((seconds[0], seconds[-1]))
    return answer


def expand(scene, bounds):
    start, end = bounds
    check(all(type(x) is int for x in (scene, start, end))
          and scene >= 0 and 0 < start <= end, "Expected a one-based inclusive interval")
    return {(scene, n) for n in range(start, end + 1)}


def assert_bookmarks(actual, expected):
    """Identity is the full coordinate. An extra copy of a correct item is a failure."""
    found = Counter(actual)
    check(all(type(s) is int and type(t) is int and s >= 0 and t >= 1 for s, t in found),
          "Invalid coordinates")
    check(all(count == 1 for count in found.values()), "Duplicate saved point")
    check(set(found) == set(expected), "Wrong saved points")
