"""Rebuild the delivery keys from the two original briefs, independently of any site."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parent
EXPECTED = json.loads((ROOT / "expected.json").read_text())


def check(answers):
    source = [(ROOT.parent / "brief" / k / "request.txt").read_text() for k in "xy"]
    x, y = source
    bags = answers["x"]
    assert all(bags[k] in x for k in ("brand", "collection", "page"))
    assert "처음 쪽지에 적혀 있는 건 뜸부기" in x and bags["initial"] == "DT-21"
    found = re.findall(r"^(\w+) (DT-\d+) · ([\d,]+)원 · ([\d×]+)\n(.+)$", x, re.M)
    assert len(found) == len(bags["values"]) == 4
    assert len({sku for _, sku, *_ in found}) == 4
    for name, sku, price, size, words in found:
        data = bags["values"][sku]
        assert data["name"] == name
        assert data["price_krw"] == int(price.replace(",", ""))
        assert data["inside_cm"] == list(map(int, size.split("×")))
        assert data["filename"] == f"들참-{sku}.txt"
        assert " ".join(data[k] for k in ("illustration", "use", "care")) == words
    assert bags["values"][bags["initial"]]["name"] == "뜸부기"

    booths = answers["y"]
    assert all(booths[k] in y for k in ("brand", "date", "time", "reminder"))
    assert "Each tray holds six headsets." in y
    assert "Booth A has the Salt Steps player and trays H1 and H2." in y
    assert booths["initial"] == "S2"
    assert booths["perTray"] == 6 and booths["total"] == 24
    cues = {"Salt Steps": "two ferry bells", "Glass Yard": "a bottle rolling"}
    assert "Salt Steps starts with “two ferry bells” and Glass Yard with “a bottle rolling”" in y
    assert len(booths["values"]) == 6
    for name, sound in cues.items():
        other, = set(cues) - {name}
        for n in range(1, 4):
            data = booths["values"][name[0] + str(n)]
            ids = ["H1", "H2", "H3", "H4"]
            assert data == {
                "A": dict(player=name, opening_sound=sound, trays=ids[:n], headsets=6*n),
                "B": dict(player=other, opening_sound=cues[other], trays=ids[n:], headsets=24-6*n),
            }


if __name__ == "__main__":
    check(EXPECTED)
    print("4 bags, 6 allocations")
