"""Build compact recipes from completed first-use evidence. Never collect unfinished visits."""
import argparse
from collections import Counter
from hashlib import sha256
import json
import re

from finished import inspect
from ledger import describe
from packets import RUN, assignments, digest, view
from research.confirmed import local


COLUMNS = ('id','assignment','plan','change','withheld','answerFrames','saveSteps',
           'scrollY','changedFrames','peak','firstTXT','secondTXT')
ALLOWED = re.compile(r'c \d+ \d+|key (?:ArrowDown|Enter)|w -?\d+')
QUOTES = re.compile(r'[“‘"「]([^“”‘’"「」]+)[”’"」]')


def require(condition, why):
    if not condition:
        raise ValueError(why)


def summarize(events, audit, documents):
    """Describe the paths seen here. Stop on unhandled cases instead of dropping steps."""
    frames = [e for e in events if 'name' in e]
    require(frames[0] == dict(stage=-1,name='001.png',actions=['open']), 'unexpected initial frame')
    routes = [[],[]]
    held = []
    pos = 0
    for e in events:
        if 'route' in e:
            action, = e['route']
            require(e['stage'] in (1,2) and ALLOWED.fullmatch(action), 'check step before sharing')
            routes[e['stage']-1].append(action)
            pos += 1
        elif 'withheld' in e:
            require(e == dict(stage=1,withheld='c',reason='select-open'), 'check withheld event')
            held.append(str(pos))
        elif e.get('dialog') or e.get('stopped'):
            raise ValueError('unhandled dialog or interruption')
    require(pos+1 == len(frames), 'one frame for each action')
    shots = [e['screen'] for e in events if 'answer' in e]
    require(shots == [f'{n:03}.png' for n in (1,1+len(routes[0]),pos+1)], 'wrong stage')
    for event, frame in zip(frames, audit['frames'], strict=True):
        require(event['name']==frame['name'] and event['stage']==frame['stage']
                and frame['scroll'][0]==0 and frame['matches']==[frame['key']], 'replay frame')
    require(shots == [f['name'] for f in audit['selected']], 'replay answer frames')
    replay = audit['replay']
    changes = replay['differences']
    require(set(replay['changed'])==set(changes) and set(changes)<={e['name'] for e in frames}
            and len(frames)==replay['pictures'] and replay['files']==2, 'replay counts')
    delivered = [e for e in events if e.get('file')]
    attempts = [i['attempt'] for i in audit['inspected'] if i['save']]
    require(len(attempts)==2 and audit['aligned'] and [e['after'] for e in delivered]==attempts,
            'review receipt evidence')
    last = [e for e in events if e.get('answer')][-1]
    quotes = QUOTES.findall(last['answer'])
    require(len(quotes)==last['filesShown']==len(documents)==2, 'check excerpts manually')
    hashes = []
    for e, doc, quote in zip(delivered,documents,quotes,strict=True):
        require(e['stage']==2 and e['visible'] and not e.get('failed') and e['bytes']==len(doc)
                and e['sha256']==sha256(doc).hexdigest(), 'file missing or changed')
        require(quote in doc.decode('utf-8-sig'), 'excerpt mismatch')
        hashes.append(e['sha256'])
    require(hashes[0]!=hashes[1], 'same receipt twice')
    return [*('|'.join(chunk) for chunk in routes), ','.join(held) or '-',
            ','.join(s[:-4] for s in shots), ','.join(map(str,attempts)),
            ','.join(str(f['scroll'][1]) for f in audit['frames']),
            str(len(changes)),str(max((m['peak'] for m in changes.values()),default=0)), *hashes]


def table(base):
    jobs = assignments()
    keys = sorted(key for key in jobs if key.startswith('u'))
    index = json.loads(local(base+'/operator.json').read_text())
    require(set(index['sealed'])>=set(keys) and set(index['replay'])==set(keys), 'finish u01–32 first')
    notes = {(j['pair'],j['side'],j['case']):local(base+'/'+k+'/note.txt').read_bytes()
             for k,j in jobs.items() if k.startswith('n')}
    lines = ['\t'.join(COLUMNS)]
    totals = Counter()
    for key in keys:
        data = inspect(base,key)
        task = jobs[key]
        pair, side = task['pair'], task['side']
        first = RUN/'pair'/side/'views'/pair/(view(task['width'],'start')+'.png')
        if data['pictures']['001.png'] != digest(first):
            print('compare opening pixels',key)
        events = list(map(json.loads,local(data['source']).read_text().splitlines()))
        folder = index['replay'][key]
        require(re.fullmatch(r'audit-\w+',folder), 'bad audit path')
        audit = json.loads(local('work/0006/'+folder+'/'+key+'.json').read_text())
        require(data['source']==audit['folder']+'/events.jsonl', 'wrong replay')
        docs = [notes[pair,side,when] for when in ('one','two')]
        row = [key,describe(task),*summarize(events,audit,docs)]
        require(len(row)==len(COLUMNS), 'wrong columns')
        lines.append('\t'.join(row))
        totals.update(frames=len(data['pictures']), changed=int(row[-4]), held=int(row[4]!='-'),
                      excerpts=2, files=2)
    print(dict(totals))
    return '\n'.join(lines)+'\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('--write',action='store_true')
    args = parser.parse_args()
    target = RUN/'paths.tsv'
    payload = table(args.base).encode('utf8')
    if args.write:
        with target.open('xb') as f:
            f.write(payload)
    require(target.read_bytes()==payload, 'check paths.tsv')
    print('paths.tsv SHA-256',digest(target))
