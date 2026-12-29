"""Per-project comparison records. Python 3.10+ on Linux. No design metrics."""
import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import sys
import tempfile
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent
RUNS = ROOT / "runs"
PARTS = ("brief", "bench", "draft")
LOCAL = ".review-local"


def check(ok, why):
    if not ok:
        raise ValueError(why)


def save(file, obj):
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=file.parent,
                                     delete=False) as tmp:
        json.dump(obj, tmp, indent=2, ensure_ascii=False)
        tmp.write("\n")
    os.replace(tmp.name, file)


def read(run):
    return json.loads((run / "state.json").read_text(encoding="utf-8"))


def signature(folder, require=True):
    check(folder.is_dir() and not folder.is_symlink(), f"폴더 필요 • {folder}")
    h = hashlib.sha256()
    has_data = False
    for p in sorted(folder.rglob("*")):
        check(not p.is_symlink(), f"심볼릭 링크 제외 • {p}")
        if p.is_dir():
            continue
        check(p.is_file(), f"일반 파일만 포함해 주세요 • {p}")
        h.update(p.relative_to(folder).as_posix().encode() + b"\0")
        h.update(str(p.stat().st_size).encode() + b"\0")
        with p.open("rb") as f:
            for block in iter(lambda: f.read(1024 * 512), b""):
                has_data = True
                h.update(block)
    check(has_data or not require, f"자료가 비었습니다 • {folder}")
    return h.hexdigest()


def paths():
    if not RUNS.exists():
        return []
    return sorted((d for d in RUNS.iterdir() if d.is_dir() and d.name.isdigit()),
                  key=lambda d: int(d.name))


def approved(history):
    for r in reversed(history):
        state = read(r)
        if state.get("decision") == "adopt":
            src = r / "frozen/draft"
            check(signature(src) == state["inputs"]["draft"],
                  f"채택본 손상 • {src} 백업 확인 필요")
            return src
    seed = ROOT / "seed"
    if seed.exists():
        signature(seed)
        return seed
    return None


def stage(state):
    return state["stage"] if state else "ready"


def begin(history):
    source = approved(history)
    idx = int(history[-1].name) + 1 if history else 1
    r = RUNS / f"{idx:04d}"
    RUNS.mkdir(exist_ok=True)
    files = {name: ROOT / name for name in PARTS}
    if source:
        files["baseline"] = source
    stamps = {k: signature(p) for k,p in files.items()}
    with tempfile.TemporaryDirectory(dir=RUNS) as td:
        tmp = Path(td) / "new"
        for k,p in files.items():
            shutil.copytree(p, tmp / "frozen" / k)
            check(signature(tmp / "frozen" / k) == stamps[k], "준비 중 입력이 변경됐습니다.")
        for name in ("before","after"):
            for part in ("out","views"):
                (tmp / name / part).mkdir(parents=True)
        record = {"stage":"making", "id":r.name, "inputs":stamps,
                  "baseline":str(source.relative_to(ROOT)) if source else None,
                  "started":datetime.now(timezone.utc).isoformat()}
        save(tmp / "state.json",record)
        tmp.rename(r)
    print(f"{r.relative_to(ROOT)} • 기준 = {record['baseline'] or '개발 중인 스킬 미사용'}")
    print("같은 brief로 before/out과 after/out을 제작하세요. 비교용 이미지는 양측 views에 보관하세요.")


def check_outputs(data):
    expected = {"before/out", "before/views", "after/out", "after/views", "pair"}
    check(data.get("order") in (["before", "after"], ["after", "before"])
          and isinstance(data.get("outputs"), dict) and set(data["outputs"]) == expected,
          "짝 배정과 검토 원본을 확인하세요.")


def receipt(data):
    """The same order on identical screens still belongs to a particular draw."""
    fields = ("id", "draw", "order", "outputs", "preview")
    record = {k: data[k] for k in fields if k in data}
    packed = json.dumps(record, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(packed.encode()).hexdigest()


def check_receipt(state):
    if "receipt" in state or "draw" in state:
        check(state.get("draw") and receipt(state) == state.get("receipt"),
              "검토를 시작할 때와 배정 또는 자료가 다릅니다.")


def review_state(r, state):
    """Keep A/B out of the shared record until review.md is complete."""
    if "receipt" not in state:  # Earlier, self-contained reviewing records
        check_outputs(state)
        return state
    private = r / LOCAL
    path = private / "assignment.json"
    check(not private.is_symlink() and path.is_file() and not path.is_symlink(),
          f"{r.name} 검토 중 • 로컬 배정 기록이 없습니다. "
          "pair를 반복하지 말고 처음 배부한 작업 트리와 NEXT.md를 확인하세요.")
    data = json.loads(path.read_text(encoding="utf-8"))
    check(isinstance(data, dict) and data.get("id") == state["id"] == r.name
          and set(data) - {"preview"} == {"id", "draw", "order", "outputs"}
          and (set(data) - {"id"}).isdisjoint(state), "검토 배정 기록 확인 필요")
    combined = {**state, **data}
    check_outputs(combined)
    check_receipt(combined)
    return combined


def unchanged(r, state):
    if state["stage"] == "making":
        check(not any(p.exists() or p.is_symlink() for p in
                      (r / "pair", r / LOCAL, r / "compare.html")),
              "이전 검토 자료가 남았습니다. pair를 반복하지 말고 원래 배정과 NEXT.md를 확인하세요.")
    elif state["stage"] == "reviewing":
        state = review_state(r, state)
    elif state["stage"] == "revealed":
        check_outputs(state)
        check_receipt(state)
    for k,stamp in state["inputs"].items():
        current = ROOT / (state["baseline"] if k == "baseline" else k)
        for p in (r / "frozen" / k, current):
            check(signature(p) == stamp, f"비교 도중 입력 변경 • {p} • 원복하거나 invalid 처리 후 다시 시작하세요.")
    for k,stamp in state.get("outputs",{}).items():
        check(signature(r/k,False) == stamp, f"비교 후 결과 변경 • {k} • 다시 비교하세요.")
    optional_preview(r, state)
    if "review" in state:
        check(review_hash(r) == state["review"], "공개 이후 검토 기록이 변경됐습니다. 원본을 보존하세요.")
    return state


def review_hash(r):
    note = r / "review.md"
    check(note.is_file() and not note.is_symlink() and note.read_text(encoding="utf-8").strip(),
          "버전 공개 전에 review.md에 실제 검토 근거를 작성하세요.")
    return hashlib.sha256(note.read_bytes()).hexdigest()


def optional_preview(r, state):
    if "preview" in state:
        preview = r / "compare.html"
        check(preview.is_file() and not preview.is_symlink() and
              hashlib.sha256(preview.read_bytes()).hexdigest() == state["preview"],
              "검토용 화면이 달라졌습니다. 원본 복구 또는 무효 처리가 필요합니다.")


def pair(r,state):
    check(stage(state) == "making", "제작 단계에서만 pair를 실행하세요.")
    unchanged(r,state)
    order = ["before","after"]
    if secrets.randbelow(2):
        order.reverse()
    stamps = {}
    for side in order:
        for part in ("out","views"):
            k = f"{side}/{part}"
            stamps[k] = signature(r/k, part=="out")
    dest = r / "pair"
    with tempfile.TemporaryDirectory(dir=r) as td:
        tmp = Path(td)/"pair"
        for name,side in zip(("A","B"), order):
            for part in ("out","views"):
                shutil.copytree(r/side/part,tmp/name/part)
                check(signature(tmp/name/part,part=="out")==stamps[f"{side}/{part}"],
                      "복사 중 결과 변경")
        stamps["pair"] = signature(tmp)
        tmp.rename(dest)
    data = {"id": r.name, "draw": secrets.token_hex(16), "order": order, "outputs": stamps}
    try:
        if all(any((dest/x/"views").rglob("*")) for x in ("A","B")):
            from review_page import build_page
            build_page(dest/"A/views", dest/"B/views", r/"compare.html")
            data["preview"] = hashlib.sha256((r/"compare.html").read_bytes()).hexdigest()
            print(f"선택용 HTML • runs/{r.name}/compare.html")
    except (ValueError,OSError,ImportError) as e:
        print("선택용 HTML 생략 •",e)
    private = r / LOCAL
    private.mkdir(mode=0o700)
    save(private / "assignment.json", data)
    state = {**state, "stage": "reviewing", "receipt": receipt(data)}
    save(r / "state.json", state)
    print("배부 전 status를 확인하고 reviewing 단계와 NEXT.md를 기록하세요.")
    print("검토자에게는 과제, 필요한 평가 지침과 pair/A 및 pair/B만 전달하세요. 검토 기록은 이 회차 review.md에 저장하세요.")


def show_order(s):
    print(" • ".join(k+" = "+v for k,v in zip(("A","B"), s["order"])))


def main(args):
    history = paths()
    r = history[-1] if history else None
    s = read(r) if r else None
    step = stage(s)
    act = args.command
    if act == "status":
        if step not in ("ready","closed"):
            unchanged(r,s)
        current = approved(history)
        print(f"{ROOT.name} • {r.name if r else '시작 전'} • {step}")
        if step == "reviewing":
            print("기존 배부와 완료 응답을 NEXT.md에서 대조하세요. pair를 반복하지 마세요.")
            if "receipt" not in s:
                print("이전 형식입니다. 배정 순서가 든 state.json은 reveal 전까지 공개하지 마세요.")
        if step == "revealed":
            show_order(s)
        if s and s.get("decision"):
            print(s["decision"],s["reason"],"\n다음 행동 •",s["next"])
        print("현재 기준 •",current.relative_to(ROOT) if current else "개발 중인 스킬 미사용")
        return
    if act == "begin":
        check(step in ("closed","ready"), "진행 중 회차부터 마치세요.")
        return begin(history)
    if act == "export":
        src = approved(history)
        check(src is not None and src != ROOT/"seed","아직 채택한 스킬이 없습니다.")
        dest = ROOT/"exports"/src.parent.parent.name
        if dest.exists():
            check(signature(src)==signature(dest),"수정된 내보내기 폴더를 보존합니다. 경로를 바꾼 뒤 재시도하세요.")
        else:
            shutil.copytree(src,dest)
        print("검증된 제작용 파일 •",dest)
        return
    check(step not in ("ready","closed"), "열린 회차가 없습니다.")
    if act == "pair":
        return pair(r,s)
    if act=="reveal":
        check(step in ("reviewing","revealed"),"먼저 pair를 실행하세요.")
        s = unchanged(r,s)
        s.update(stage="revealed",review=review_hash(r))
        save(r/"state.json",s)
        return show_order(s)
    check(args.reason.strip() and args.next.strip(), "이유와 다음 행동을 남겨 주세요.")
    if args.verdict!="invalid":
        check(step=="revealed","먼저 review.md를 남기고 reveal을 실행하세요.")
        unchanged(r,s)
    s.update(stage="closed",decision=args.verdict,reason=args.reason.strip(),
             next=args.next.strip(),ended=datetime.now(timezone.utc).isoformat())
    save(r/"state.json",s)
    print(f"{r.name} • {s['decision']} • {s['reason']}\n다음 행동 • {s['next']}")


if __name__=="__main__":
    cli = argparse.ArgumentParser(description="설계 실험의 비교 조건과 변경 이력을 관리합니다.")
    sub = cli.add_subparsers(dest="command", required=True)
    for name in ("status","begin","pair","reveal","export"):
        sub.add_parser(name)
    d = sub.add_parser("decide")
    d.add_argument("verdict",choices=("adopt","keep","hold","invalid"))
    d.add_argument("--reason",required=True)
    d.add_argument("--next",required=True)
    args=cli.parse_args()
    try:
        with (ROOT/".lab.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            main(args)
    except (OSError,ValueError,KeyError,shutil.Error) as e:
        sys.exit(f"진행 확인 필요 • {e}")
