"""Compare repeated scenes, keeping visible artwork separate from adjacent text."""
from itertools import combinations, product

from PIL import ImageChops


def artwork(frames, region, *, first, second):
    """Return exact duplicate regions in a complete two-choice grid.

    Images must come from the same settled viewport and share the same caption.
    Coordinates are (left, top, right, bottom), in screenshot pixels.
    A difference is a prompt for inspection, not evidence of correct identity.
    """
    pairs = list(product(first, second))
    if len(set(pairs)) != len(pairs) or len(pairs) < 2 or set(frames) != set(pairs):
        raise ValueError("Missing, duplicate or unexpected combinations")
    left, top, right, bottom = region
    size = frames[pairs[0]].size
    if not (0 <= left < right <= size[0] and 0 <= top < bottom <= size[1]):
        raise ValueError("Region outside frame")
    samples = {}
    for pair in pairs:
        frame = frames[pair]
        if frame.size != size:
            raise ValueError("Inconsistent viewport")
        samples[pair] = frame.crop(region).convert("RGB")
    duplicates = []
    for a, b in combinations(pairs, 2):
        delta = ImageChops.difference(samples[a], samples[b])
        if delta.getbbox() is None:
            duplicates.append((a, b))
    return duplicates


def find_phrase(scene, phrase, *, editing):
    """Return matching Android text nodes, never infer legibility from their presence."""
    if not phrase:
        raise ValueError("Expected non-empty text")
    return [v for v in scene["views"]
            if v.get("text") == phrase and ("selection" in v) == editing]


def lines_in_view(node):
    """Unknown for custom drawings or an absent layout. Inspect pixels separately."""
    fields = ("text", "layoutEnd", "lastLineInView", "lastBaselineInView", "ellipsis", "intersects")
    if any(key not in node for key in fields):
        return None
    # Android Layout addresses UTF-16 code units.
    length = len(node["text"].encode("utf-16-le")) // 2
    return (node["intersects"] and node["lastLineInView"] and node["lastBaselineInView"]
            and node["layoutEnd"] == length and node["ellipsis"] == 0)


def line_parts(node):
    """Recover English or Korean layout slices, including spaces and explicit breaks.

    Return None if this layout does not describe the entire string without ellipses.
    Pixel occlusion, transformations and reading order require separate checks.
    """
    ends, text = node.get("lineEnds"), node.get("text")
    if (not isinstance(text, str) or not isinstance(ends, list) or not ends
            or node.get("lines") != len(ends) or node.get("ellipsis") != 0):
        return None
    data = text.encode("utf-16-le")
    rows = []
    start = 0
    for i, end in enumerate(ends):
        if (type(end) is not int or not start <= end <= len(data)//2
                or (start == end and (i+1 != len(ends) or (text and not text.endswith("\n"))))):
            return None
        try:
            rows.append(data[2*start:2*end].decode("utf-16-le"))
        except UnicodeDecodeError:
            return None
        start = end
    return rows if 2*start == len(data) else None
