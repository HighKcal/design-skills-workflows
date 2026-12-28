"""W5 review assignments. The operator sees these rows, each reader sees one anonymous copy."""
from collections import Counter
from itertools import combinations, product

from rule import JOBS, ORDERS, PAIRS, PANELS, SIDES, TURNS, WIDTHS

sequence = ("x1", "y2", "x2", "y1")
jobs = (("flow","390"),("handoff","1440"),("handoff","390"),("flow","1440"))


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
            out[f"u{n:02}"] = dict(**common, role=role, side=side)
            out[f"v{n:02}"] = dict(**common, panel=PANELS[JOBS.index(role)], order=order if j == 0 else order[::-1])
    for i, (pair, role) in enumerate(product(sequence, JOBS)):
        width = "390" if pair.startswith("x") else "1440"
        for j, side in enumerate(ORDERS[(i+i//2)%2]):
            out[f"n{i*2+j+1:02}"] = dict(pair=pair, role=role, width=width, side=side)
    return out


def verify():
    core = [(b, s, p, (job,w)) for b,s,p,job,w,_ in grid()]
    for i,j in combinations(range(4),2):
        assert len(set((r[i],r[j]) for r in core)) == 16
    readers = assignments()
    assert len(readers) == 144
    for key, dims, levels in (
        ("u", ("pair","role","width","side","turn"), (PAIRS,JOBS,WIDTHS,SIDES,TURNS)),
        ("v", ("pair","panel","width","order","turn"), (PAIRS,PANELS,WIDTHS,ORDERS,TURNS)),
        ("n", ("pair","role","side"), (PAIRS,JOBS,SIDES)),
    ):
        rows = [r for k,r in readers.items() if k.startswith(key)]
        actual = Counter(tuple(r[field] for field in dims) for r in rows)
        assert actual == Counter(product(*levels))
    for i in range(1,33,2):
        early, late = [readers[f"u{n:02}"] for n in (i,i+32)]
        for key in ("block","slot","pair","width","role"):
            assert early[key] == late[key]
        assert early["side"] != late["side"]
    print("64 single-site, 64 visual, 16 file-only assignments")


if __name__ == "__main__":
    verify()
    for key,row in sorted(assignments().items()):
        print(key,*row.values())
