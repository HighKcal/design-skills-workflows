"""One local viewing at a time. No answers until the current image paths are shown."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

from research.confirmed import local


def sheets(base):
    spec = json.loads(local(base + '/show.json').read_text(encoding='utf8'))
    if not isinstance(spec, list) or not spec:
        raise ValueError('no stages')
    for panel in spec:
        if set(panel) != {'question', 'files'}:
            raise ValueError('unexpected stage')
        if not isinstance(panel['question'], str) or not panel['question'].strip():
            raise ValueError('empty question')
        if not isinstance(panel['files'], dict) or not panel['files']:
            raise ValueError('missing images')
        for name, checksum in panel['files'].items():
            if not re.fullmatch('[a-z0-9-]+[.]png', name):
                raise ValueError('unexpected image name')
            path = local(base + '/' + name)
            if checksum != sha256(path.read_bytes()).hexdigest():
                raise ValueError('image changed')
    return spec


def show(base, lines, say=print):
    panels = sheets(base)
    lines = iter(lines)
    destination = local(base + '/answers.jsonl')
    with destination.open('x', encoding='utf8') as out:
        def keep(data):
            print(json.dumps(data, ensure_ascii=False), file=out, flush=True)
        for n, panel in enumerate(panels, 1):
            say(f"{n}. " + panel['question'])
            for name in panel['files']:
                say(str(local(base + '/' + name)))
            say('화면을 차례로 본 뒤 answer 답변 한 줄 | quit')
            for line in lines:
                if line.strip() == 'quit':
                    return False
                if match := re.fullmatch(r'answer\s+(.+)', line.strip()):
                    keep(dict(stage=n, **panel, answer=match[1]))
                    break
                say('answer 뒤에 답변을 적어 주세요.')
            else:
                return False
        keep(dict(complete=True))
    say('기록 완료')
    return True


def answers(base, text):
    """Check the completed copy against the original assignment after sign-off."""
    panels = sheets(base)
    rows = [json.loads(line) for line in text.splitlines()]
    if len(rows) != len(panels) + 1 or rows[-1] != {'complete': True}:
        raise ValueError('incomplete')
    result = []
    for n, (row, panel) in enumerate(zip(rows[:-1], panels, strict=True), 1):
        answer = row.pop('answer', '')
        if (not isinstance(answer, str) or not answer.strip() or row != dict(stage=n, **panel)
                or list(row['files']) != list(panel['files'])):
            raise ValueError('missing answer or altered panel')
        result.append(answer)
    return result


if __name__ == '__main__':
    if Path.cwd() != Path(__file__).resolve().parents[1]:
        sys.exit('run from web/')
    if not show(sys.argv[1], sys.stdin):
        sys.exit('미완료')
