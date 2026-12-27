"""Replay the two 0007 deliveries. Coordinates apply only to these renders."""
import argparse
from dataclasses import dataclass
import json
import re
from pathlib import Path

from PIL import Image, ImageChops

from lab import check
from research.cases.shadow import audience, magnification, measure
from research.compose.run import local, run


@dataclass(frozen=True)
class Board:
    cloth: tuple[int, int, int, int]
    left: int
    right: int
    rail_y: int
    button_y: int
    controls: tuple[int, int, int, int, int, int]


# Index by the shortcut printed next to the recall control. Bounds exclude the curtains.
BOARDS = {
    "G": [Board((89, 51, 731, 436), 54, 766, 518, 469, (222, 268, 388, 538, 680, 772)),
          Board((169, 64, 1071, 605), 106, 1134, 704, 645, (306, 358, 695, 868, 1034, 1137))],
    "R": [Board((97, 54, 723, 430), 72, 748, 510, 465, (113, 273, 395, 518, 671, 776)),
          Board((163, 64, 1077, 612), 102, 1138, 706, 653, (140, 344, 700, 860, 1056, 1176))],
}


def keys(recall):
    actions = []

    def shot(name):
        actions.append({"shot": name})

    def key(name, n=1):
        actions.extend([{"key": name}] * n)

    for prefix in ("s", "l"):
        if prefix == "l":
            actions.append({"resize": [1240, 800]})
            key("HOME")
            shot("05")
            key(recall)
            shot("06")
            key("DELETE")
            key("HOME")
        else:
            shot("01")
        shot(prefix + "0")
        key("SHIFT+RIGHT", 54)
        for i in range(54, 85):
            if i > 54:
                key("SHIFT+RIGHT")
            shot(f"{prefix}{i}")
        key("SHIFT+RIGHT", 4)
        shot(prefix + "88")
        key("END")
        shot(prefix + "end")
        key("SHIFT+RIGHT")
        shot(prefix + "stop")
        key("HOME")
        key("LEFT")
        shot(prefix + "low")
        key("SHIFT+RIGHT", 68)
        if prefix == "s":
            shot("02")
        key("M")
        if prefix == "s":
            shot("03")
        key("M")
        key("RIGHT")
        shot(prefix + "one")
        key("LEFT")
        key("SHIFT+RIGHT", 6)
        if prefix == "s":
            shot("04")
        shot(prefix + "moved")
        key(recall)
        shot(prefix + "return")
        key("SHIFT+LEFT")
        key("M")
        key("HOME")
        key(recall)
        shot(prefix + "changed")
        key("SHIFT+RIGHT")
        key("M")
        key("SHIFT+RIGHT", 6)
        shot(prefix + "again")
    return actions


def pointer(recall):
    actions = []
    for prefix, b in zip("sl", BOARDS[recall]):
        if prefix == "l":
            actions.append({"resize": [1240, 800]})

        def capture(label):
            actions.append({"shot": prefix + label})

        def button(x, label):
            actions.append({"click": [x, b.button_y]})
            capture(label)

        minus, plus, start, mark, go, clear = b.controls
        a, end, y = b.left, b.right, b.rail_y
        capture("base")
        actions.append({"mouseDrag": [a, y, round(a + (end - a) * .6), y]})
        capture("drag")
        button(mark, "marked")
        button(start, "reset")
        button(go, "return")
        button(plus, "plus")
        button(plus, "twice")
        actions.append({"key": "LEFT"})
        capture("key")
        button(minus, "same")
        actions.extend([{"click": [end, y]}, {"key": "RIGHT"}])
        capture("end")
        actions.extend([{"mouseDrag": [end, y, a, y]}, {"key": "LEFT"}])
        capture("begin")
        button(go, "still")
        button(clear, "clear")
        button(start, "home")
        actions.append({"key": "TAB"})
        capture("tab")
        actions.append({"key": "SHIFT+RIGHT"})
        capture("step")
        actions.append({"key": "HOME"})
    return actions


def first_action():
    # Both independent viewers chose the same button in each design. The point is inside both.
    button = {"click": [675, 467]}
    return ([{"key": "SHIFT+RIGHT"}] * 68 + [{"key": "M"}] + [{"key": "SHIFT+RIGHT"}] * 6 +
            [{"shot": "question"}, button, {"shot": "pressed"}, {"move": [15, 10]}, {"shot": "away"},
             {"key": "LEFT"}, {"shot": "moved"}, button, {"shot": "again"}])


def image(folder, key):
    with Image.open(folder / (key + ".png")) as im:
        return im.convert("RGB")


def same(folder, keys, rect=None):
    def pixels(key):
        frame = image(folder, key)
        return (frame.crop(rect) if rect else frame).tobytes()
    first = pixels(keys[0])
    for k in keys[1:]:
        check(first == pixels(k), f"{keys[0]} and {k} differ")


def verify_state(folder, name, mm, saved=None):
    data = json.loads((folder / (name + ".json")).read_text())
    nodes = data["layers"][0]["merged"]
    number = f"{mm / 10:.1f}"
    states = [n["state"].split()[-2] for n in nodes if "state" in n]
    check(states == [number], f"{name}: ruler {states} vs {number}")
    labels = [t for n in nodes for t in n.get("text", [])]
    check(number in labels, f"{name}: readout")
    scene, = [n["description"][0] for n in nodes if n.get("description", [""])[0].startswith("객석")]
    lengths = re.compile(r"(?<![0-9.+-])([0-9]+[.][0-9]) cm")
    check(lengths.findall(scene) == [number], f"{name}: cloth description")
    recall = [t for t in labels if "cm로" in t or "표시로 " in t]
    if saved is None:
        check(not recall, f"{name}: expected no tape")
    else:
        check(len(recall) == 1 and lengths.findall(recall[0]) == [f"{saved / 10:.1f}"],
              f"{name}: tape {recall}")


def verify_keys(folder, recall, views):
    for p, b in zip("sl", BOARDS[recall]):
        rect = b.cloth
        ref = image(folder, p + "0")
        verify_state(folder, p + "0", 0)
        sections = []
        errors = []
        for d in [*range(54, 85), 88]:
            tag = f"{p}{d}"
            verify_state(folder, tag, 10 * d)
            delta = measure(ref, image(folder, tag), rect)
            if d >= 60:
                check(delta.top is not None, f"{tag}: no visible change")
                errors.append(abs(delta.top - 16 * magnification(d)) * (rect[3] - rect[1]) / 60)
            if d in (72, 80):
                section = delta.shape_on_paper(15, d)
                check(len(section) == 2, f"{tag}: expected two visible spans")
                sections.append([x for span in section for x in span])
        shift = max(abs(x - y) for x, y in zip(*sections))
        print(p, f"top error up to {max(errors):.3f}px, paper edges differ by up to {shift:.3f}cm")
        check(max(errors) <= 2, "Check the highest visible pixel, cloth bounds and clipping")
        # Each edge can move by a pixel in either capture. The shapes are curved.
        tolerance = 2 * 100 / (rect[2] - rect[0]) / magnification(72)
        check(shift <= tolerance, "Recheck horizontal scaling, occlusion and the sampled height")
        for key, mm, saved in [("end", 1199, None), ("stop", 1199, None), ("low", 0, None),
                               ("one", 681, 680), ("moved", 740, 680), ("return", 680, 680),
                               ("changed", 670, 670), ("again", 740, 680)]:
            verify_state(folder, p + key, mm, saved)
        for names in [("68", "return"), ("0", "low"), ("74", "moved", "again"),
                      ("67", "changed"), ("end", "stop")]:
            same(folder, [p + name for name in names], rect)
    for n, (mm, tape) in enumerate([(0, None), (680, None), (680, 680),
                                     (740, 680), (0, 680), (680, 680)], 1):
        verify_state(folder, f"{n:02}", mm, tape)
        check((views / f"{n:02}.png").read_bytes() == (folder / f"{n:02}.png").read_bytes(),
              f"Different render for view {n}")
    small, large = BOARDS[recall]
    same(folder, ["s68", "02", "03"], small.cloth)
    same(folder, ["s74", "04"], small.cloth)
    same(folder, ["l0", "05"], large.cloth)
    same(folder, ["l68", "06"], large.cloth)


def verify_pointer(folder, recall):
    for p, b in zip("sl", BOARDS[recall]):
        # The nearest whole horizontal pixel to 60% does not always land on 72.0 cm.
        mm = 721 if p == "s" and recall == "R" else 720
        for name in ("base", "home", "tab"):
            verify_state(folder, p + name, 0)
        verify_state(folder, p + "drag", mm)
        for name, value in [("marked", mm), ("reset", 0), ("return", mm), ("plus", mm + 1),
                            ("twice", mm + 2), ("key", mm + 1), ("same", mm), ("end", 1199),
                            ("begin", 0), ("still", mm)]:
            verify_state(folder, p + name, value, mm)
        verify_state(folder, p + "clear", mm)
        verify_state(folder, p + "step", 10)
        for names in [("drag", "marked", "return", "same", "still", "clear"),
                      ("base", "reset", "begin", "home")]:
            same(folder, [p + name for name in names], b.cloth)


def verify_action(folder, recall, views):
    check((folder / "question.png").read_bytes() == (views / "04.png").read_bytes(),
          "First action must start at the reviewed frame")
    for name, mm in [("question", 740), ("pressed", 680), ("away", 680), ("moved", 679), ("again", 680)]:
        verify_state(folder, name, mm, 680)
    same(folder, ["pressed", "again"])
    diff = ImageChops.difference(image(folder, "pressed"), image(folder, "away"))
    check(diff.getbbox() == ((613, 449, 748, 489) if recall == "G" else (590, 445, 752, 485)),
          "Unexpected changes on pointer exit")
    rect = BOARDS[recall][0].cloth
    check(image(folder, "pressed").crop(rect).tobytes() == image(views, "03").crop(rect).tobytes(),
          "Recalled shadow differs")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("recall", choices=BOARDS)
    cli.add_argument("destination", type=Path)
    cli.add_argument("--part", choices=("keys", "pointer", "guess"), default="keys")
    args = cli.parse_args()
    source, folder = local(args.source), local(args.destination)
    views = local(source.parent.parent / "views")
    recall = args.recall
    actions = {"keys": keys(recall), "pointer": pointer(recall), "guess": first_action()}[args.part]
    run(source, folder, 820, 600, actions, repeat=True)
    if args.part == "keys":
        verify_keys(folder, recall, views)
        screen = audience(image(views, "02"), BOARDS[recall][0].cloth)
        screen.save(local(folder / "audience.png"))
    elif args.part == "pointer":
        verify_pointer(folder, recall)
    else:
        verify_action(folder, recall, views)


if __name__ == "__main__":
    main()
