"""Re-render stored originals without changing a closed run. Source replay is opt-in."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import sys
from xml.etree.ElementTree import ParseError
from zipfile import BadZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import lab
from review_page import build_page
from tools.audit_run import audit
from tools.render import local, render
from tools.stage_result import validate


def build_argv(run, side, build):
    """Give reviewed code only the resources originally available to that producer."""
    lab.check(side in ("before", "after"), "제작 경로 확인 필요")
    package = run / "frozen" / ("baseline" if side == "before" else "draft")
    args = [os.environ["RUNTIME_NODE"], run / side / "out/build.mjs", build, run / "frozen/brief"]
    if package.is_dir():
        args.append(package)
    return args


def replay(run_id, dest, rebuild=False):
    """Return checks made in this environment. Save the evidence on mismatch too."""
    checked, skipped = audit(run_id, lab.ROOT)
    run = lab.RUNS / run_id
    s = lab.read(run)
    lab.check(s["decision"] != "invalid", "무효 회차는 보존 자료만 검사하세요.")
    folder = local(dest)
    lab.check(folder.is_relative_to(local(".work")) and folder != local(".work"),
              "새 .work/ 하위 경로가 필요합니다.")
    folder.mkdir(parents=True)
    summary = {"audited": checked, "not_archived_locally": skipped, "renders": {}, "matches": {}}
    matches = summary["matches"]
    for side in ("before", "after"):
        root = run / side / "out"
        rendering = folder / side
        expected = s["outputs"][side + "/views"]
        result = render(root / "deck.pptx", rendering, include_hidden=True)
        matches[side + "/views"] = lab.signature(rendering / "views") == expected
        summary["renders"][side] = {
            k: result[k] for k in ("sha256", "width", "renderer", "rasterizer", "fonts")
        }
        if rebuild:
            source = root / "build.mjs"
            build = folder / (side + "-build")
            subprocess.run(build_argv(run, side, build), check=True, timeout=240)
            # Some reviewed builders already render the final. Keep that evidence and
            # always do our own render, including any hidden slides, in a fresh folder.
            supplied = build / "actual"
            fresh = folder / (side + "-render") if supplied.exists() else supplied
            render(build / "out/deck.pptx", fresh, include_hidden=True)
            validate(build, source)
            if fresh != supplied:
                matches[side + "/producer-views"] = lab.signature(supplied / "views") == expected
            matches[side + "/rebuilt-views"] = lab.signature(fresh / "views") == expected

    if "preview" in s:
        # The original page includes its run number in the title. Keep that name for an exact check.
        page = folder / run_id / "compare.html"
        first, second = (folder / side / "views" for side in s["order"])
        build_page(first, second, page)
        matches["compare.html"] = sha256(page.read_bytes()).hexdigest() == s["preview"]
    (folder / "replay.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n",
                                        encoding="utf-8")
    return matches


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run_id")
    parser.add_argument("dest", type=Path, help="New directory under .work/")
    parser.add_argument("--rebuild", action="store_true",
                        help="Also execute each reviewed build.mjs with the frozen brief")
    try:
        results = replay(**vars(parser.parse_args()))
        for name, passed in results.items():
            print("일치" if passed else "차이 확인 필요", "•", name)
        if not all(results.values()):
            sys.exit(1)
    except (OSError, ValueError, KeyError, BadZipFile, ParseError, subprocess.SubprocessError) as error:
        sys.exit(f"재현 미완료 • {error}")
