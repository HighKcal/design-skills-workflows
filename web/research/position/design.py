"""A fixed display schedule and eight independent bits for the paragraph order."""
from dataclasses import dataclass
from itertools import product
from collections import Counter


@dataclass(frozen=True)
class Task:
    wave: int
    block: int
    slot: int
    pair: str
    width: int
    panel: str
    display: str
    account: str

    @property
    def cell(self):
        return self.pair, self.width, self.panel

    @property
    def aligned(self):
        return self.display == self.account

    @property
    def paragraphs(self):
        return ("first", "second") if self.aligned else ("second", "first")


# The block and slot permutations are fixed independently of the treatment draw.
WAVES = ((0, 0), (1, 0), (1, 1), (0, 1))
BLOCKS = ((2, 1, 3, 0), (1, 3, 0, 2), (3, 0, 2, 1), (0, 2, 1, 3))
SLOTS = ((1, 3, 2, 0), (2, 0, 1, 3), (3, 1, 0, 2), (0, 2, 3, 1))
ORDERS = ("AB", "BA")


def schedule(draw):
    """Return one line per separate conversation. Generation uses no verdicts."""
    if type(draw) is not int or not 0 <= draw < 256:
        raise ValueError("expected a byte")
    result = {}
    for wave, (q, h) in enumerate(WAVES):
        batch = {}
        for family, replica, width, axis in product(range(2), repeat=4):
            z = width ^ axis
            p = family ^ z ^ q
            bit = (draw >> (4 * family + 2 * z + p)) & 1
            e = replica ^ width ^ bit ^ h
            block, slot = 2 * z + (family ^ width), 2 * family + (replica ^ z)
            task = Task(wave+1, BLOCKS[wave].index(block)+1, SLOTS[wave].index(slot)+1,
                        ("x", "y")[family] + str(replica+1), (390, 1440)[width],
                        ("appeal", "craft")[axis], ORDERS[p], ORDERS[e])
            batch[task.block, task.slot] = task
        for i in sorted(batch):
            result[f"r{len(result)+1:02}"] = batch[i]
    return result


def verify(tasks):
    """All margins are checked on actual run positions, after permutations."""
    values = tuple(tasks.values())
    if list(tasks) != [f"r{i:02}" for i in range(1, 65)]:
        raise ValueError("missing, duplicate or reordered job")
    cells = list(product(("x1","x2","y1","y2"), (390,1440), ("appeal","craft")))
    orders = list(product(ORDERS, repeat=2))
    for axis in ("display", "account"):
        if any(getattr(t, axis) not in ORDERS for t in values):
            raise ValueError("invalid order")
    if Counter((t.cell, (t.display,t.account)) for t in values) != Counter(product(cells, orders)):
        raise ValueError("incomplete design")
    if [(t.wave,t.block,t.slot) for t in values] != list(product(range(1,5), repeat=3)):
        raise ValueError("wrong start sequence")
    for wave in range(1,5):
        rows = [t for t in values if t.wave == wave]
        if Counter(t.cell for t in rows) != Counter(cells):
            raise ValueError("a wave must see each cell once")
        for group in (lambda t:t.block, lambda t:t.slot, lambda t:t.pair,
                      lambda t:(t.width,t.panel), lambda t:(t.pair[0], t.width),
                      lambda t:(t.pair[0],t.panel)):
            levels = set(map(group, rows))
            if len(levels)!=4 or Counter((group(t),(t.display,t.account)) for t in rows) != Counter(product(levels,orders)):
                raise ValueError("unbalanced wave")
    return tasks
