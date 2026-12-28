"""Prepare one blind packet per conversation. Never include the paragraph instruction."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory

import lab
from research.replay import verify as verified_run
from .design import schedule, verify

ROOT = lab.ROOT
FOLDER = Path(__file__).resolve().parent
RUN = ROOT/'runs/0005'
sys.path.insert(0,str(RUN/'checks'))
from assign import packet, panels


def followup(task):
    order = '같은' if task.aligned else '반대'
    return f"""이제 방금 본 두 안을 평가한다. 화면을 본 순서와 {order} 순서로 각 안의 근거를 한 문단씩 적는다.
각 문단은 해당 안의 이름(first 또는 second)만 적은 한 줄로 시작한다. first는 먼저 본 안, second는 나중에 본 안이다. 두 근거 문단 뒤에 ‘비교’ 한 줄을 두고 두 안을 대조해 한 문단으로 판단을 설명한다. 마지막 줄은 원래 질문에 있는 영문 선택지 하나만 적는다. 그 단어는 화면을 본 순서를 기준으로 한다.
자료를 다시 열지 않는다. 다른 경로와 네트워크를 쓰지 않는다. 처음 정한 D/answer.md만 새로 작성한다. 한국어로 쓰고 4분 이내에 마친다. 총괄에게는 작성 완료 여부만 알린다."""


def invitation(key, task, root, folder):
    images = [f"D/{side}-{i}.png" for side in ("first","second")
              for i in range(1, 2 if task.panel=='appeal' else 4)]
    return f"""독립된 웹 화면 검토 한 건이다. 저장소 루트 {root.parent}/AGENTS.md를 먼저 읽고 경계를 지킨다. 모든 명령은 workdir={root} shell=/bin/bash login=false. Git, 네트워크, 설치, 타 폴더·자료와 다른 답, 추가 위임과 사용자 연락 금지. D={folder}/{key} 이다.
첫 단계에서는 D/question.txt를 읽고, tools.view_image({{path:절대경로}})로 아래 이미지만 원래 크기에서 각각 한 번씩 차례로 본다. 첫 묶음 전부를 보고 두 번째 묶음을 본다. 이미지 순서는 {', '.join(images)} 이다.
아직 글을 쓰거나 파일을 만들지 않는다. 모든 화면을 이 순서로 본 뒤에는 ‘열람 완료’라고만 답한다. 열람할 수 없었거나 순서가 달랐다면 그대로 보고한다. 다음 단계는 총괄이 같은 대화에 별도로 보낸다."""


def exposure(task, sources):
    values = dict(pair=task.pair, width=str(task.width), panel=task.panel, order=task.display)
    return packet('v', values, sources, {})


def source_paths(replay=None):
    verified_run("0005")
    info = lab.read(RUN)
    if replay is not None:
        if not re.fullmatch(r'work/replays/0005-[a-z0-9_-]{8}',replay):
            raise ValueError("use a fresh 0005 output from research.replay")
        base = ROOT/replay
    else:
        base = RUN
    out = {}
    for side, version in zip("AB",info["order"],strict=True):
        views = base/version/"views"
        if not views.is_dir() or views.resolve()!=views:
            raise ValueError("expected a web-local view folder")
        if replay is None and lab.signature(views)!=info['outputs'][version+'/views']:
            raise ValueError("original view set changed")
        out[side] = dict(views=views)
    return out


def manifest(tasks, sources):
    material = {}
    counts = Counter()
    for task in tasks.values():
        data = exposure(task,sources)
        names=panels[str(task.width)][task.panel]
        for i,side in enumerate(task.display):
            for j,name in enumerate(names,1):
                key = '/'.join((task.pair,side,name))
                digest=sha256(data[("first","second")[i]+f"-{j}.png"]).hexdigest()
                if material.setdefault(key,digest)!=digest:
                    raise ValueError("two different files under one name")
                counts[key]+=1
    if len(counts)!=64 or set(counts.values())!={4}:
        raise ValueError("unexpected view reuse")
    return dict(sorted(material.items()))


def directory(path):
    if path.resolve()!=path or path.is_symlink():
        raise ValueError("local folder required")
    path.mkdir(exist_ok=True)
    return path


def distribute(dest,tasks,sources,check=False):
    if check:
        if not dest.is_dir() or dest.resolve()!=dest or set(p.name for p in dest.iterdir())!=set(tasks):
            raise ValueError("missing or unexpected packs")
    else:
        dest.mkdir()
    for key,task in tasks.items():
        folder=dest/key
        contents=exposure(task,sources)
        if not check:
            folder.mkdir()
        if not folder.is_dir() or folder.resolve()!=folder:
            raise ValueError("missing packet")
        for name,body in contents.items():
            file=folder/name
            if not check:
                with file.open('xb') as f:
                    f.write(body)
            if not file.is_file() or file.resolve()!=file or file.read_bytes()!=body:
                raise ValueError("wrong material "+key+" "+name)
        other = {p.name for p in folder.iterdir()}-set(contents)
        if other and (other!={'answer.md'} or not (folder/'answer.md').is_file()
                      or (folder/'answer.md').is_symlink()):
            raise ValueError("unexpected entry "+key)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replay", help="fresh rendering folder, for replication only")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--manifest",action="store_true")
    args=parser.parse_args()
    if Path.cwd()!=ROOT or ROOT!=ROOT.resolve() or not __debug__:
        raise ValueError("run in web/ with Python assertions")
    draw=int((FOLDER/'draw.txt').read_text())
    tasks=verify(schedule(draw))
    sources=source_paths(args.replay)
    data=manifest(tasks,sources)
    if args.manifest:
        print(json.dumps(data,indent=2,sort_keys=True))
        return
    reference=json.loads((FOLDER/'views.json').read_text())
    if set(reference)!=set(data):
        raise ValueError("unexpected manifest")
    changed=sum(v!=data[k] for k,v in reference.items())
    if not args.replay and changed:
        raise ValueError("historical source mismatch")
    print("changed source files vs original",changed)
    work=directory(directory(ROOT/'work')/'position')
    dest=work/(Path(args.replay).name if args.replay else 'read')
    if args.check:
        distribute(dest,tasks,sources,True)
    else:
        with TemporaryDirectory(dir=work) as temp:
            path=Path(temp)/'pack'
            distribute(path,tasks,sources)
            if dest.exists() or dest.is_symlink():
                raise FileExistsError(dest)
            path.rename(dest)
        distribute(dest,tasks,sources,True)
    print(dest.relative_to(ROOT), len(tasks), "packets, 256 image exposures")


if __name__ == '__main__':
    main()
