"""Verify producer evidence, then copy one untouched final and its render to an open run."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import sys
from zipfile import ZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import lab
from tools.render import local, order


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate_delivery(result):
    """Check the final file and images, including for examples outside blind review."""
    result = local(result)
    deck = local(result / "out/deck.pptx")
    check = json.loads(local(result / "private/checks.json").read_text())
    render = json.loads(local(result / "actual/render.json").read_text())
    lab.check(check["finalSha256"] == render["sha256"] == digest(deck), "PPTX와 검증·렌더 해시 불일치")
    lab.check(check["packageIntegrity"]["status"] == "pass" and check["firstPartyImport"]["passed"],
              "파일 검사 또는 재개봉 확인 필요")
    slides = order(deck)
    lab.check(len(slides) == check["firstPartyImport"]["slideCount"] == len(render["slides"]),
              "장수 불일치")
    images = []
    for item, frame in zip(slides, render["slides"]):
        lab.check(all(frame[k] == v for k, v in item.items()), "장 대응 불일치")
        lab.check(frame.get("image") == f"{item['slide']:04d}.png", "전체 장 렌더 필요")
        img = local(result / "actual/views" / frame["image"])
        lab.check(img.read_bytes().startswith(b"\x89PNG\r\n\x1a\n") and digest(img) == frame["sha256"],
                  f"이미지 검증 필요 • {img}")
        images.append(img)
    lab.check({local(result / "preview" / p.name).name for p in images} ==
              {p.name for p in (result / "preview").glob("*.png") if not p.is_symlink()},
              "제작 미리보기 누락 또는 여분")
    return deck, images


def validate(result, source, extra=()):
    # Producer identity must also be checked by eye, including labels in artwork.
    deck, images = validate_delivery(result)
    source = local(source)
    clues = list(extra) + ["/home/", ".work/", "frozen/draft", "frozen/baseline", "audience-pptx",
                           "after/out", "before/out", "SKILL.md"]
    def inspect_text(s, where):
        for clue in clues:
            lab.check(clue.casefold() not in s.casefold(), f"식별 단서 확인 • {where} • {clue}")
    inspect_text(source.read_text(), source.name)
    with ZipFile(deck) as package:
        for name in package.namelist():
            if name.endswith((".rels", ".xml")):
                inspect_text(package.read(name).decode("utf-8-sig"), name)
    return deck, source, images


def stage(run_id, side, result, source, extra):
    lab.check(re.fullmatch(r"[0-9]{4,}", run_id) and side in ("before", "after"), "회차·경로 오류")
    run = local(Path("runs") / run_id)
    lab.check(lab.paths()[-1] == run, "마지막 회차만 허용")
    state = lab.read(run)
    lab.check(state["stage"] == "making", "열린 제작 단계에서만 허용")
    lab.unchanged(run, state)
    deck, source, images = validate(result, source, extra)
    out, views = (local(run / side / name) for name in ("out", "views"))
    lab.check(not any(out.iterdir()) and not any(views.iterdir()), "기존 결과 보존")
    for src, dest in [(deck, out / "deck.pptx"), (source, out / "build.mjs"),
                      *((img, views / img.name) for img in images)]:
        with dest.open("xb") as fp, src.open("rb") as reader:
            shutil.copyfileobj(reader, fp)
        lab.check(digest(src) == digest(dest), "복사 불일치")
    print(f"{run_id} {side} • {len(images)}장, 원본과 재현 코드 복사 • {digest(deck)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_id")
    parser.add_argument("side", choices=["before", "after"])
    parser.add_argument("result", type=Path, help="Final build directory containing out/, preview/, private/, actual/")
    parser.add_argument("source", type=Path)
    parser.add_argument("--exclude", action="append", dest="extra", default=[], help="Additional identity clue")
    try:
        stage(**vars(parser.parse_args()))
    except (ValueError, KeyError, IndexError, OSError) as error:
        sys.exit(f"복사 전후 확인 필요 • {error}")
