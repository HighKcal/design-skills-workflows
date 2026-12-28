"""Read the published, individually coded evidence. Applications never send answers."""
from collections import Counter
import json
from pathlib import Path
import re

from .design import schedule, verify
from .measure import CODES, diagnostic, randomization

here = Path(__file__).resolve().parent
HEADINGS = {('first','second'):'fs', ('second','first'):'sf'}


def line(key, t, observed, raw, code, reason):
    if code not in CODES or raw not in (*CODES, '-') or observed not in ('fs','sf','?'):
        raise ValueError("unknown column value "+key)
    if code != raw and code!='unknown':
        raise ValueError("never reverse an answer "+key)
    if not reason.strip() or re.search(r'[|\r\n]',reason):
        raise ValueError("need one line of evidence "+key)
    cell = ' '.join(map(str,t.cell))
    return (f"| {key} | {t.wave} | {cell} | {t.display} | {t.account} | "
            f"{observed} | {raw} | {code} | {reason.strip()} |")


def read(body, draw):
    tasks=verify(schedule(draw))
    codes={}
    order=Counter()
    for row in body.splitlines():
        if not re.match(r'^\s*\|?\s*r\d+\s*\|',row,re.I):
            continue
        fields=[part.strip() for part in row.strip().split("|")]
        if len(fields)!=11:
            raise ValueError("invalid row")
        key=fields[1]
        if key not in tasks or key in codes:
            raise ValueError("unexpected row "+key)
        t=tasks[key]
        if row!=line(key,t,*fields[6:10]):
            raise ValueError("different assignment "+key)
        codes[key]=fields[8]
        order['missing' if fields[6]=='?' else 'as assigned' if fields[6]==HEADINGS[t.paragraphs] else 'reversed']+=1
    if list(codes)!=list(tasks):
        raise ValueError("expected 64 rows in assignment order")
    return codes,order


def report(body,draw):
    codes,order=read(body,draw)
    return dict(**diagnostic(schedule(draw),codes),paragraphs=order,
                exact=randomization(draw,codes))


if __name__=='__main__':
    print(json.dumps(report((here/'ballots.md').read_text(),int((here/'draw.txt').read_text())),
                     indent=2,sort_keys=True))
