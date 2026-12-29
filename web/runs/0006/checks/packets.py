"""Assemble single-site, single-note, visual and engineering copies after pairing."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

from note import material

RUN = Path(__file__).resolve().parents[1]
ROOT = RUN.parents[1]
BENCH = RUN / 'frozen/bench'
sys.path[:0] = [str(BENCH), str(ROOT)]
import lab
from lab import check
from research.confirmed import local
from schedule import assignments, PAIRS, SIDES, WIDTHS, verify

FLAT = {'index.html','style.css','main.js'}
STAGES = ('start','use')


def load(path):
    return json.loads(path.read_text(encoding='utf8'))


def write(path, body):
    with path.open('x', encoding='utf8') as out:
        print(json.dumps(body, ensure_ascii=False, indent=2), file=out)


def digest(path):
    check(path.resolve() == path and path.is_file(), 'expected a regular file')
    return sha256(path.read_bytes()).hexdigest()


def sources(path):
    check({p.name for p in path.iterdir()} == FLAT, 'incomplete or extra source')
    return {file:digest(path / file) for file in sorted(FLAT)}


def view(width, stage):
    n = 1 + WIDTHS.index(width) + 2 * STAGES.index(stage)
    return f'{n:02}-{width}-{stage}'


def locate(reports, pair, hashes):
    # Identify each browser visit from its contents without looking up the order in state.
    matched = [r for r in reports if r['pair'] == pair and r['sources'] == hashes]
    check(len(matched) == 1, 'need a unique capture by source')
    return matched[0]


def index_pictures(pictures, anonymous, pairs=PAIRS):
    reports = load(pictures / 'visits.json')
    check(len(reports) == len(pairs)*2, 'need all captures')
    files = {}
    for pair in pairs:
        seen = set()
        for name in SIDES:
            site = anonymous / name / 'out' / pair
            entry = locate(reports, pair, sources(site))
            origin = entry['side']
            check(origin in ('before','after') and origin not in seen, 'duplicate or invalid origin')
            seen.add(origin)
            scenes = {s['name']:s for s in entry['scenes']}
            required = {view(w,t) for w in WIDTHS for t in STAGES}
            check(set(scenes) == required and len(entry['scenes']) == 4, 'four distinct scenes')
            for key, scene in scenes.items():
                png = anonymous / name / 'views' / pair / (key + '.png')
                check(scene['png'] == digest(png), 'view not from this capture')
            for width in WIDTHS:
                case = {}
                docs = scenes[view(width,'use')]['files']
                check(set(docs) == {'one','two'}, 'two plans per visit')
                for when, doc in docs.items():
                    note = pictures / origin / 'receipts' / pair / width / (when + '.txt')
                    check(digest(note) == doc['sha256'] and note.stat().st_size == doc['bytes'], 'changed TXT')
                    case[when] = (note, doc)
                check(docs['one']['sha256'] != docs['two']['sha256'], 'repeat instead of change')
                files[pair,name,width] = case
    return files


def collect(anonymous, files, base, jobs, questions):
    visual = {}
    for key,row in sorted(jobs.items()):
        pair, width = row['pair'], row['width']
        prompt = questions[pair[0]]
        dest = base / key
        dest.mkdir()
        if key.startswith('v'):
            png = view(width, row['panel']) + '.png'
            src = [anonymous / side / 'views' / pair / png for side in row['order']]
            visual[key] = {'sources':[p.relative_to(ROOT).as_posix() for p in src],
                           'hashes':[digest(p) for p in src], 'goal':prompt[row['panel']]}
            continue
        side = row['side']
        if key.startswith('u'):
            site = anonymous / side / 'out' / pair
            shutil.copytree(site, dest / 'site')
            check(sources(site) == sources(dest / 'site'), 'site changed')
            write(dest / 'plan.json', {'width':int(width), 'stages':prompt['stages']})
        elif key.startswith('n'):
            note, doc = files[pair,side,width][row['case']]
            shutil.copyfile(note, dest / 'note.txt')
            write(dest / 'note.json', {'name':doc['name'], 'sha256':doc['sha256'], 'question':prompt['note']})
            material(dest.relative_to(ROOT).as_posix())
        else:
            raise ValueError('unknown audience')
    return visual


def technical(anonymous, base):
    for pair in PAIRS:
        dest = base / ('t' + pair)
        dest.mkdir()
        request = RUN / 'frozen/brief' / pair[0] / 'request.txt'
        shutil.copyfile(request, dest / 'request.txt')
        for side in SIDES:
            site = anonymous / side / 'out' / pair
            shutil.copytree(site, dest / side)
            check(sources(site) == sources(dest / side), 'changed technical copy')


def prepare(folder):
    check(Path.cwd() == ROOT and re.fullmatch(r'work/0006/pictures-[\w-]+', folder), 'use a capture under work/0006')
    state = lab.read(RUN)
    check(state['stage'] == 'reviewing', 'pair before providing review copies')
    lab.unchanged(RUN, state)
    verify()
    anonymous = RUN / 'pair'
    pictures = local(folder)
    files = index_pictures(pictures, anonymous)
    base = Path(tempfile.mkdtemp(prefix='readers-', dir=pictures.parent))
    relative = base.relative_to(ROOT).as_posix()
    print(relative, flush=True)
    questions = load(BENCH / 'questions.json')
    visual = collect(anonymous, files, base, assignments(), questions)
    technical(anonymous, base)
    write(base / 'visual.json', visual)
    write(base / 'assignments.json', assignments())
    write(base / 'deliveries.json', {
        '/'.join(key):{when:spec for when,(_,spec) in row.items()} for key,row in files.items()
    })
    subprocess.run(['./with-env','node','runs/0006/checks/present.mjs', relative], check=True)
    lab.unchanged(RUN, state)
    print('complete', relative)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pictures')
    prepare(parser.parse_args().pictures)
