"""A small known difference at 1x and identical images at larger type."""
import argparse
import json
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from lab import ROOT, check
from research.android.run import INSTALL, local, run


def samples(destination):
    folder = local(destination)
    check(folder.parent == ROOT / ".local" and folder != INSTALL and not folder.exists(),
          "새 .local/ 하위 폴더가 필요합니다.")
    source = ROOT / "tests/fixtures/android/MainActivity.java"
    code = source.read_text(encoding="utf-8")
    height = "i == 0 ? 200 : 42"
    check(code.count(height) == 1, "교정용 예제의 높이 확인")
    actions = [{"shot": "base"}, {"fontScale": 1.7}, {"shot": "large"}]
    with TemporaryDirectory(dir=folder.parent) as temporary:
        root = Path(temporary)
        fixed = root / source.name
        fixed.write_text(code.replace(height, "200"), encoding="utf-8")
        for label, activity in (("A", source), ("B", fixed)):
            rendered = root / label
            run(activity, rendered, actions=actions)
            data = json.loads((rendered / "base.json").read_text(encoding="utf-8"))
            columns = [v for v in data["views"] if v.get("text", "").startswith("새벽에")]
            check(len(columns) == 2 and columns[0]["text"] == columns[1]["text"],
                  "양쪽의 원문이 일치해야 합니다.")
            check([v["lastLineInView"] for v in columns] == [True, label == "B"],
                  "첫 장의 마지막 줄 판독 조건 확인")
        check((root / "A/base.png").read_bytes() != (root / "B/base.png").read_bytes(),
              "첫 장의 차이가 사라졌습니다.")
        # Deliberately use the same rendering twice for an exact tie.
        for label in ("A", "B"):
            side = root / "pair" / label
            side.mkdir(parents=True)
            shutil.copyfile(root / label / "base.png", side / "01.png")
            shutil.copyfile(root / "B/large.png", side / "02.png")
        (root / "pair").rename(folder)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    try:
        samples(parser.parse_args().folder)
    except (OSError, ValueError) as error:
        raise SystemExit(f"정지 화면 교정 보류 • {error}") from None
