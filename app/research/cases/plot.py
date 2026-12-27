"""Cross-check rendered bar centres in the two dark 산란 chart layouts."""
from lab import check


def tone(red, green, blue):
    # Specific to the three fills and software compositing of this experiment.
    if green > red + 32 and green > blue + 4:
        return "low"
    if red > green + 32 and red > blue + 37:
        return "new"
    if blue > red + 31 and blue > green + 34:
        return "prior"
    return None


def check_strip(strip, previous, current):
    """Top to bottom, excluding the zero rule. Reject a correct tip on a broken bar."""
    expected = "low" if current <= 16 else "new" if previous <= 16 else "prior"
    rows = [i for i, item in enumerate(strip) if item == expected]
    check(rows and all(item in (None, expected) for item in strip), "Wrong fill")
    first = round((1 - current/24) * len(strip))
    check(abs(rows[0] - first) <= 3 and len(strip) - rows[-1] <= 4, "Wrong height")
    check(rows == list(range(rows[0], rows[-1] + 1)), "Gap in bar")


def verify_columns(q, old, new):
    tree = q.tree()
    image = q.grab()
    data = {item["name"]: item["rect"] for item in tree if item["name"]}

    def axis(label):
        rect, = [item["rect"] for item in tree if item["text"] == label and item["rect"][0] > 200]
        return int(rect[1] + rect[3]/2)

    top, zero = axis("24 ms"), axis("0")
    check(zero - top > 100 and len(old) == len(new) == 24, "Unexpected plot")
    for t, (previous, current) in enumerate(zip(old, new), 1):
        left, _, width, _ = data[f"sample{t}"]
        x = int(left + width/2)
        strip = [tone(*image.pixelColor(x, y).getRgb()[:3]) for y in range(top, zero)]
        try:
            check_strip(strip, previous, current)
        except ValueError as error:
            raise ValueError(f"At {t}s, {previous} → {current} ms • {error}") from error
