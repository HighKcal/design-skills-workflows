"""Package an audited, adopted export only. No installation or remote write."""
import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZipInfo

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import lab
from tools.audit_run import audit, local, number


def latest(root):
    history = [p for p in local(root, "runs").iterdir() if p.name.isascii() and p.name.isdigit()]
    for run in sorted(history, key=lambda p: int(p.name), reverse=True):
        local(root, f"runs/{run.name}/state.json")
        if lab.read(run).get("decision") == "adopt":
            return run.name
    raise ValueError("채택한 스킬이 없습니다.")


def build(source):
    """Use a stable member order, Unix modes, date and uncompressed bytes."""
    header = (source / "SKILL.md").read_text(encoding="utf-8")
    meta = re.match(r"\A---\n(.*?)\n---(?:\n|\Z)", header, re.DOTALL)
    lab.check(meta is not None and re.search(r"(?m)^name: audience-pptx$", meta[1])
              and re.search(r"(?m)^description: \S", meta[1]), "제작 스킬 이름과 설명 확인 필요")
    archive = BytesIO()
    with ZipFile(archive, "w") as package:
        for path in sorted(source.rglob("*")):
            lab.check(not path.is_symlink(), "패키지에 링크를 담지 않습니다.")
            if path.is_dir():
                continue
            rel = path.relative_to(source)
            lab.check(path.is_file() and "\\" not in str(rel) and not any(
                p.startswith(".") or p in {"__pycache__", "node_modules"} for p in rel.parts),
                f"내보내기 구성 확인 필요 • {rel}")
            item = ZipInfo("audience-pptx/" + rel.as_posix(), date_time=(1980, 1, 1, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            package.writestr(item, path.read_bytes())
    return archive.getvalue()


def package(root, run_id=None, check=False):
    run_id = latest(root) if run_id is None else run_id
    number(run_id)
    verified, skipped = audit(run_id, root)
    label = f"exports/{run_id}"
    lab.check(label in verified, f"채택·내보내기를 확인하지 못한 회차 • {run_id}")
    source = local(root, label)
    data = build(source)
    state = lab.read(root / "runs" / run_id)
    lab.check(lab.signature(source) == state["inputs"]["draft"], "묶는 동안 내보내기 변경")
    path = local(root, f"releases/audience-pptx-{run_id}.zip")
    if not check and not path.exists():
        path.parent.mkdir(exist_ok=True)
        with path.open("xb") as output:
            output.write(data)
    lab.check(path.is_file() and path.read_bytes() == data, "압축 파일 누락 또는 불일치 • 기존 파일 보존")
    return path, sha256(data).hexdigest(), skipped


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("run_id", nargs="?", help="채택한 회차 번호. 생략하면 최근 채택본")
    cli.add_argument("--check", action="store_true", help="새 파일 생성 없이 재현 검사만 실행")
    try:
        archive, digest, gaps = package(lab.ROOT, **vars(cli.parse_args()))
        print(archive.relative_to(lab.ROOT), digest)
        for gap in gaps:
            print("회차 자료 미검증 •", gap)
    except (KeyError, OSError, ValueError) as exc:
        sys.exit(f"배포본 확인 필요 • {exc}")
