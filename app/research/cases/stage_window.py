"""Post-review check of 0007 in two new Xvfb sessions. Run from app/."""
import argparse
from pathlib import Path

from PIL import ImageChops

from lab import check
from research.cases.rehearsal import BOARDS, image, pointer, same, verify_pointer
from research.compose.run import LOCAL, local, run
from research.compose.window import exercise


def compare(scene, window, key):
    verify_pointer(scene, key)
    frames = {item["shot"] for item in pointer(key) if "shot" in item}
    check({p.stem for p in window.glob("*.png")} == frames, "Incomplete window sequence")
    for prefix, board in zip("sl", BOARDS[key]):
        # Compare a series inside one backend before comparing different renderers.
        for names in [("drag", "marked", "return", "same", "still", "clear"),
                      ("base", "reset", "begin", "home")]:
            same(window, [prefix + name for name in names], board.cloth)
        maxima, changed = [], []
        for name in sorted(n for n in frames if n.startswith(prefix)):
            a, b = image(scene, name), image(window, name)
            check(a.size == b.size, f"{name}: viewport mismatch")
            diff = ImageChops.difference(a, b)
            panel = (0, board.cloth[3], a.width, a.height)
            check(diff.crop(panel).getbbox() is None, f"{name}: controls differ")
            maxima.append(max(high for low, high in diff.getextrema()))
            r, g, blue = diff.split()
            mask = ImageChops.lighter(r, ImageChops.lighter(g, blue))
            changed.append(a.width * a.height - mask.histogram()[0])
        print(f"{key} {prefix}: {len(maxima)} control panels identical, "
              f"{min(changed)}–{max(changed)} pixels differ, maximum channel delta {max(maxima)}")
        check(max(maxima) <= (1 if key == "R" else 2), "Color changes exceed the observed range")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("destination", type=Path)
    args = cli.parse_args()
    folder = local(args.destination)
    check(LOCAL in folder.parents and not folder.exists(), "Choose a fresh .local/ destination")
    for role, key in [("before", "G"), ("after", "R")]:
        source = Path("runs/0007") / role / "out/App.kt"
        scene, window = folder / role / "scene", folder / role / "window"
        actions = pointer(key)
        run(source, scene, 820, 600, actions, repeat=True)
        exercise(source, window, 820, 600, actions)
        compare(scene, window, key)


if __name__ == "__main__":
    main()
