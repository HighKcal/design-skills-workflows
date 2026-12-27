"""Find where exactly one more logical pixel separates two clipped names."""
import json

from lab import check
from research.names.render import HERE, OWN, frame
from research.quick import session


def series(dest, group, names, mode, pair):
    a, b = pair
    records, edges = [], []
    with session(HERE / "Names.qml", 320, 432) as trial:
        for width in range(320, 391):
            _, data, pixels = frame(trial, names, mode, width, 16)
            records.append(dict(width=width, same=pixels[a] == pixels[b],
                                truncated=[data[n-1]["truncated"] for n in pair]))
        changes = [curr["width"] for prev, curr in zip(records, records[1:]) if prev["same"] != curr["same"]]
        check(changes, "No width transition")
        for transition in changes:
            for size in (16, 17):
                for width in (transition, transition - 1):
                    key = f"{group}-{width}-{size}-{mode}"
                    _, data, pixels = frame(trial, names, mode, width, size, dest / (key + ".png"))
                    _, moved, swapped = frame(trial, names[3:] + names[:3], mode, width, size,
                                              dest / (key + "-reversed.png"))
                    check(pixels[a] == swapped[b] and pixels[b] == swapped[a], "Position dependence")
                    check([x["height"] for x in data] == [x["height"] for x in moved], "Row displacement")
                    if size == 16:
                        check((pixels[a] == pixels[b]) == records[width-320]["same"], "Unstable edge")
                    edges.append(dict(key=key, width=width, size=size, same=pixels[a] == pixels[b],
                                      regions=[[0, data[n-1]["top"], width, data[n-1]["height"]] for n in pair],
                                      truncated=[data[n-1]["truncated"] for n in pair]))
    return dict(group=group, mode=mode, pair=pair, changes=changes, samples=records, edges=edges)


def sweep(dest, prints):
    dest.mkdir()
    result = [series(dest, "reports", OWN, "middle", (2, 5)),
              series(dest, "prints", prints, "two", (3, 6))]
    for case in result:
        print(case["group"], "changes at", case["changes"])
    (dest / "result.json").write_text(json.dumps(result, indent=2) + "\n")
    return result
