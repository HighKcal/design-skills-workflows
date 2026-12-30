"""Independent event-level checks for 막간. Local minutes, half-open ranges."""
from collections import Counter
from dataclasses import dataclass, replace


@dataclass(frozen=True, order=True)
class Event:
    """Values read from one committed reservation, independent of selection."""

    day: int
    start: int
    end: int
    title: str
    place: str = ""

    def __post_init__(self):
        if not all(type(v) is int for v in (self.day, self.start, self.end)) or not (
                4 <= self.day <= 17 and 0 <= self.start < self.end <= 1440):
            raise ValueError("Check the calendar date, start and end in minutes")
        if not isinstance(self.title, str) or not self.title.strip() or not isinstance(self.place, str):
            raise ValueError("Check reservation name and place")


DATES = (4, 6, 8, 11, 13, 15)
NEW_TIME = (6, 11, 13, 15)
CALL = Event(11, 870, 900, "표지 문구 통화")


def original():
    return tuple(Event(d, 600, 660, "유리 정원 낭독", "소리숲 스튜디오") if d == 8 else
                 Event(d, 840, 900, "유리 정원 낭독", "집 녹음실") for d in DATES)


def adjusted(days=NEW_TIME):
    return tuple(replace(e, start=e.start + 60, end=e.end + 60) if e.day in days else e
                 for e in original())


def fits(events, start):
    """The editor offers a 30-minute call on the 11th."""
    return all(e.day != 11 or e.end <= start or start + 30 <= e.start for e in events)


def choices(events):
    events = tuple(events)
    return tuple(t for t in (870, 930) if fits(events, t))


def match(actual, expected):
    """Report missing and surplus events including duplicated calls."""
    current, goal = Counter(actual), Counter(expected)
    if current != goal:
        raise ValueError(f"누락 {list((goal-current).elements())} / 초과 {list((current-goal).elements())}")
