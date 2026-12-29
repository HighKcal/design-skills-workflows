"""W6 review assignments. The operator sees these rows, each reader sees one anonymous copy."""
from collections import Counter
from itertools import combinations, product

PAIRS = ("x1", "x2", "y1", "y2")
WIDTHS = ("390", "1440")
SIDES = ("A", "B")
PANELS = ("start", "use")
TURNS = ("one", "two")
ORDERS = ("AB", "BA")
CASES = ("one", "two")
CELLS = tuple(product(PAIRS, WIDTHS))

sequence = ("y1", "x2", "y2", "x1")
jobs = (("start","390"),("use","1440"),("use","390"),("start","1440"))


def grid():
    for block, slot in product(range(4), repeat=2):
        pair = sequence[block ^ (0,2,3,1)[slot]]
        role, width = jobs[block ^ slot]
        order = ORDERS[(block ^ (0,3,1,2)[slot]) % 2]
        yield block + 1, slot + 1, pair, role, width, order


def assignments():
    out = {}
    for i, (turn, row) in enumerate(product(TURNS, grid())):
        block, slot, pair, role, width, order = row
        # Reverse the starting side the second time. Every position has a fresh conversation.
        if turn == "two":
            order = order[::-1]
        common = dict(turn=turn, block=block, slot=slot, pair=pair, width=width)
        for j, side in enumerate(order):
            n = i*2+j+1
            if turn == "one":
                out[f"u{n:02}"] = dict(pair=pair, width=width, turn=TURNS[PANELS.index(role)], side=side)
            out[f"v{n:02}"] = dict(**common, panel=role, order=order if j == 0 else order[::-1])
    for i, (pair, role) in enumerate(product(sequence, CASES)):
        width = "390" if pair.startswith("x") else "1440"
        for j, side in enumerate(ORDERS[(i+i//2)%2]):
            out[f"n{i*2+j+1:02}"] = dict(pair=pair, case=role, width=width, side=side)
    return out


def verify():
    core = [(b, s, p, (job,w)) for b,s,p,job,w,_ in grid()]
    for i,j in combinations(range(4),2):
        assert len(set((r[i],r[j]) for r in core)) == 16
    readers = assignments()
    assert len(readers) == 112
    for key, dims, levels in (
        ("u", ("pair","width","side","turn"), (PAIRS,WIDTHS,SIDES,TURNS)),
        ("v", ("pair","panel","width","order","turn"), (PAIRS,PANELS,WIDTHS,ORDERS,TURNS)),
        ("n", ("pair","case","side"), (PAIRS,CASES,SIDES)),
    ):
        rows = [r for k,r in readers.items() if k.startswith(key)]
        actual = Counter(tuple(r[field] for field in dims) for r in rows)
        assert actual == Counter(product(*levels))
    for i in range(1,33,2):
        early, late = [readers[f"v{n:02}"] for n in (i,i+32)]
        for key in ("block","slot","pair","width","panel"):
            assert early[key] == late[key]
        assert early["order"] == late["order"][::-1]
        assert readers[f"u{i:02}"]["side"] != readers[f"u{i+1:02}"]["side"]
    print("32 single-site, 64 visual, 16 file-only assignments")


if __name__ == "__main__":
    verify()
    for key,row in sorted(assignments().items()):
        print(key,*row.values())
