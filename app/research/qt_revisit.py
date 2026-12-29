"""Independently cross order of use with order of viewing the first editor panes again."""
import argparse
import json
from pathlib import Path
import sys

from lab import ROOT, check
from research.firstlook import keep, stamp
from research.glance import directory
from research.positions import pattern
from research.qt_record import encoded, inspect, picture, private, read, sources

ORDERS = ("AB", "BA")
KINDS = ("one", "tie", "unknown")


def trial(folder):
    """Use an already assigned order, sealed into both runs before any input."""
    folder = directory(folder)
    check(not (folder / "preference.md").exists(), "이미 선택한 검토입니다.")
    meta, uses, proof = inspect(folder)
    mode = meta.get("revisit")
    check(mode in ("same", "reverse"), "처음 배정에서 재제시를 지정하세요.")
    target = private(folder) / "revisit"
    check(target.resolve() == target, "재제시 경로 확인")
    initial = [folder / f"{n}-00-editor.png" for n in (1, 2)]
    hashes = [picture(p, meta["editor"])["pixels"] for p in initial]
    check(hashes[0] != hashes[1], "첫 진행 화면이 같아 구별할 수 없습니다.")
    if mode == "reverse":
        initial.reverse()
    return meta, uses, proof, target, initial


def receipt(proof, initial):
    return stamp(encoded([proof, *(stamp(read(p)) for p in initial)]))


def sheet(meta, target, initial, index):
    # Keep the layout covered by the original assignment digest for existing records.
    if meta.get("revisitInFolder"):
        return initial[0].parent / f"revisit-{index:02}.png"
    return target / f"{index:02}.png"


def sequence(meta, proof, target, initial, count):
    """A later step requires identical earlier files and the same completed use records."""
    proof = receipt(proof, initial)
    check(read(target / "record") == proof.encode(), "재제시 직전 기록 확인")
    for i in range(count):
        check(read(sheet(meta, target, initial, i + 1)) == read(initial[i]), "재제시 화면 내용 확인")
    return proof


def show(folder, index):
    check(index in (1, 2), "재제시 순번 확인")
    meta, _, proof, target, initial = trial(folder)
    if index == 1:
        target.mkdir()
        keep(target / "record", receipt(proof, initial).encode())
    sequence(meta, proof, target, initial, index - 1)
    path = sheet(meta, target, initial, index)
    keep(path, read(initial[index - 1]))
    return path.relative_to(ROOT)


def validate(kind, why, uses):
    check(kind in KINDS and type(why) is str and 0 < len(why.strip()) <= 4096, "선택과 근거 확인")
    check(kind == "unknown" or all(u.get("controls") for u in uses), "직접 사용이 불충분합니다.")


def reply(folder, kind, why):
    meta, uses, proof, target, initial = trial(folder)
    validate(kind, why, uses)
    saved = sequence(meta, proof, target, initial, 2)
    keep(target / "choice.json", encoded(dict(kind=kind, why=why.strip(), proof=saved)))


def examine(pair, folder):
    meta, uses, proof, target, initial = trial(folder)
    saved = sequence(meta, proof, target, initial, 2)
    answer = json.loads(read(target / "choice.json"))
    check(answer["proof"] == saved, "선택 시점 확인")
    validate(answer["kind"], answer["why"], uses)
    order = meta["order"]
    apps = sources(pair)
    check(meta["digests"] == [stamp(apps[tag]) for tag in order], "작품 지문 확인")
    replay = order if meta["revisit"] == "same" else order[::-1]
    panes = {tag: stamp(read(path)) for tag, path in zip(replay, initial)}
    keys = ("editor", "output", "qt", "goal", "delay")
    return dict(name=folder.name, group=meta["group"], order=order, replay=replay,
                conditions={k: meta[k] for k in keys}, panes=panes, uses=uses,
                kind=answer["kind"], why=answer["why"])


def summarize(rows, codes):
    """The experimenter codes each unnumbered answer by its content, never by its position."""
    check(len(rows) == len(codes) == 8 and len({r["name"] for r in rows}) == 8, "독립 기록 여덟 개 필요")
    groups = {}
    trials = []
    for row, code in zip(rows, codes):
        check(all(row[k] == rows[0][k] for k in ("conditions", "panes")), "같은 과제·화면 필요")
        check(row["kind"] in KINDS and code in {"one": "AB?", "tie": "=?", "unknown": "?"}[row["kind"]],
              "같은 정도와 미확인을 나눠 기록하세요.")
        order, replay = row["order"], row["replay"]
        check(order in ORDERS and replay in ORDERS, "순서 확인")
        groups.setdefault(row["group"], []).append((order, replay, code))
    check(len(groups) == 4 and all(len(g) == 2 for g in groups.values()), "서로 다른 배정 네 쌍 필요")
    for group in groups.values():
        check(all(group[0][i] == group[1][i][::-1] for i in (0, 1)), "배정 안에서 두 순서 확인")
    for start in (0, 4):
        trial = sorted((r["order"], r["replay"], c)
                       for r, c in zip(rows[start:start+4], codes[start:start+4]))
        check(len({r["group"] for r in rows[start:start+4]}) == 2 and
              len({(a, b) for a, b, _ in trial}) == 4, "한 번에 모든 순서 조합을 사용하세요.")
        trials.append("".join(code for _, _, code in trial))
    return dict(trials=trials, patterns=[pattern(t, replay=True) for t in trials],
                repeated=[a == b and a != "?" for a, b in zip(*trials)])


def main():
    check(Path.cwd() == ROOT, "app/에서 실행하세요.")
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="op", required=True)
    show_cli = commands.add_parser("show")
    reply_cli = commands.add_parser("reply")
    for cli in (show_cli, reply_cli):
        cli.add_argument("folder", type=Path)
    show_cli.add_argument("index", choices=(1, 2), type=int)
    reply_cli.add_argument("kind", choices=KINDS)
    reply_cli.add_argument("--why", required=True)
    check_cli = commands.add_parser("check")
    check_cli.add_argument("pair", type=Path)
    check_cli.add_argument("folders", nargs="+", type=Path)
    check_cli.add_argument("--codes")
    args = parser.parse_args()
    try:
        if args.op == "show":
            path = show(args.folder, args.index)
            if path.name.startswith("revisit-"):
                print("관찰", path.name)
            else:
                print(path)
        elif args.op == "reply":
            reply(args.folder, args.kind, args.why)
            print("기록 완료")
        else:
            rows = [examine(args.pair, f) for f in args.folders]
            result = dict(rows=rows)
            if args.codes is not None:
                result["summary"] = summarize(rows, args.codes)
            print(json.dumps(result, ensure_ascii=False))
    except (OSError, KeyError, ValueError) as error:
        sys.exit(f"재제시 기록 확인 • {error}")


if __name__ == "__main__":
    main()
