"""Check presentation integrity and preserve explicitly completed replies one by one."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

from research import confirmed, show


SIGNATURE = "b6220b09f0e390e0fdb547c6ea5ccda59ed0ded51c55158841f0a269a473d704"


def digest(path):
    return sha256(confirmed.local(path).read_bytes()).hexdigest()


def collect(root, action, ids):
    if not re.fullmatch(r'work/continuity/placement-[A-Za-z0-9_-]+', root):
        raise ValueError('use a placement capture directory')
    key = root + '/material.json'
    if digest(key) != SIGNATURE:
        raise ValueError('different images or assignments, review them separately')
    entries = json.loads(confirmed.local(key).read_text())['index']
    if len(set(ids)) != len(ids):
        raise ValueError('repeated visit')
    records = {}
    for ident, code, image, sheet in entries:
        if action != 'images' and ident not in ids:
            continue
        base = root + '/' + ident
        if digest(base + '/view.png') != image or digest(base + '/show.json') != sheet:
            raise ValueError('changed presentation ' + ident)
        show.sheets(base)
        if action == 'images':
            continue
        name = base + '/answers.jsonl'
        source = confirmed.local(name).read_text()
        texts = show.answers(base, source)
        seal = base + '/copy.json'
        if action == 'take':
            confirmed.take(seal, [name])
        confirmed.check(seal, [name])
        if source != json.loads(confirmed.local(seal).read_text())[name]:
            raise ValueError('response changed during check')
        records[ident] = [code, texts]
    if set(ids) != set(records):
        raise ValueError('unknown number')
    return records


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('action', choices=['images', 'take', 'check'])
    p.add_argument('root')
    p.add_argument('ids', nargs='*', help='numbers with explicit completion messages only')
    args = p.parse_args()
    if (args.action == 'images') == bool(args.ids):
        p.error('Give numbers only for take and check.')
    print(json.dumps(collect(args.root, args.action, args.ids), ensure_ascii=False))
