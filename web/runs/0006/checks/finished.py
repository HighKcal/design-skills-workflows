"""Sign off one explicitly finished conversation, with its exact presentation."""
import argparse
import json
from pathlib import Path
import re

from packets import ROOT, RUN, BENCH, assignments, sources, digest, load, view, write
from note import answers as note_answers
from ledger import layout
from research import confirmed
from research.show import answers as visual_answers


def first(frames, folder):
    rows = [json.loads(line) for line in frames.splitlines()]
    if not rows or rows[-1] != {'complete':True}:
        raise ValueError('unfinished visit')
    pictures, replies = {}, []
    current = None
    for event in rows[:-1]:
        if 'name' in event:
            current = event['name']
            stage = len(replies) if pictures else -1
            if current != f'{len(pictures)+1:03}.png' or event['stage'] != stage or stage not in (-1,1,2):
                raise ValueError('frame skipped or in wrong stage')
            pictures[current] = digest(folder / current)
        elif 'answer' in event:
            if (event['stage'] != len(replies) or not current or event['screen'] != current
                    or not isinstance(event['answer'],str) or not event['answer'].strip()):
                raise ValueError('wrong answer or screen')
            replies.append(event['answer'])
        elif 'stopped' in event or 'complete' in event:
            raise ValueError('multiple runs')
    if len(replies) != 3:
        raise ValueError('three stages required')
    return replies, pictures


def inspect(base, key, take=False):
    if Path.cwd() != ROOT or not re.fullmatch(r'work/0006/readers-[\w-]+',base):
        raise ValueError('use experiment folder')
    if key not in assignments() and key+'A' not in layout():
        raise ValueError('unknown reviewer')
    folder = base+'/'+key
    root = confirmed.local(folder)
    kit = root.parent
    visit = None
    kind = key[0]
    if kind == 'u':
        visits = list(root.glob('visit-*'))
        if len(visits)!=1:
            raise ValueError('confirm single visit')
        visit = confirmed.local(folder+'/'+visits[0].name)
        path = visit/'events.jsonl'
    elif kind == 't':
        path = root/'report.md'
    else:
        path = root/'answers.jsonl'
    source = path.relative_to(ROOT).as_posix()
    body = confirmed.local(source).read_text(encoding='utf8')
    copy = folder+'/confirmed.json'
    signed = root/'finished.json'
    fields = {'key':key,'source':source,'sha256':digest(path)}
    if kind=='t':
        if digest(root/'request.txt') != digest(RUN/'frozen/brief'/key[1]/'request.txt'):
            raise ValueError('wrong technical brief')
        fields['sites'] = {}
        for side in ('A','B'):
            site = sources(root/side)
            if site != sources(RUN/'pair'/side/'out'/key[1:]):
                raise ValueError('wrong technical site')
            fields['sites'][side] = site
        answers = []
    else:
        row = assignments()[key]
        if row != load(kit/'assignments.json')[key]:
            raise ValueError('wrong assignment')
        questions = load(BENCH/'questions.json')[row['pair'][0]]
        pair = RUN/'pair'
        if kind == 'u':
            site = sources(root/'site')
            if (site != sources(pair/row['side']/'out'/row['pair'])
                    or load(root/'plan.json') != dict(width=int(row['width']),stages=questions['stages'])):
                raise ValueError('wrong visitor site or plan')
            fields['site'] = site
            answers, fields['pictures'] = first(body,visit)
        elif kind == 'v':
            answers = visual_answers(folder,body)
            spec = load(kit/'visual.json')[key]
            panels = load(kit/'panels.json')[key]
            fields['picture'] = digest(root/'pair.png')
            filename = view(row['width'],row['panel'])+'.png'
            expected = [digest(pair/s/'views'/row['pair']/filename) for s in row['order']]
            if (len(answers) != 2 or fields['picture'] != panels['sheet'] or expected != panels['sources']
                    or spec['goal'] != questions[row['panel']] or spec['hashes'] != panels['sources']
                    or any(not el['question'].startswith(spec['goal']+' ') for el in load(root/'show.json'))):
                raise ValueError('wrong visual goal or sheet')
        else:
            answers = note_answers(folder,body)
            one = '/'.join(row[k] for k in ('pair','side','width'))
            doc = load(kit/'deliveries.json')[one][row['case']]
            fields['file'] = digest(root/'note.txt')
            if (doc['sha256'] != fields['file'] or load(root/'note.json') !=
                    dict(sha256=fields['file'],name=doc['name'],question=questions['note'])):
                raise ValueError('wrong TXT or question')
    fields['answers'] = answers
    if take:
        fields['seal'] = confirmed.take(copy,[source])
        write(signed, fields)
    fields['seal'] = confirmed.check(copy,[source])
    if fields != load(signed):
        raise ValueError('record or presentation changed')
    return fields


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=('take','check'))
    parser.add_argument('folder')
    parser.add_argument('keys',nargs='+')
    args = parser.parse_args()
    for key in args.keys:
        data = inspect(args.folder,key,args.action=='take')
        print(key,len(data['answers']),data['seal'])
