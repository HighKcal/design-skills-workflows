"""One local TXT, its browser-suggested filename and a single question."""
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from research.confirmed import local


def material(folder):
    spec = json.loads(local(folder + '/note.json').read_text(encoding='utf8'))
    if set(spec) != {'name', 'sha256', 'question'}:
        raise ValueError('unexpected note specification')
    if not re.fullmatch(r'[^/\\\x00-\x1f]+[.]txt', spec['name'], re.I):
        raise ValueError('expected a suggested TXT name')
    if not spec['question'].strip() or len(spec['question'].splitlines()) != 1:
        raise ValueError('expected one question')
    raw = local(folder + '/note.txt').read_bytes()
    if hashlib.sha256(raw).hexdigest() != spec['sha256']:
        raise ValueError('note changed')
    return spec, raw.decode('utf-8-sig')


def show(folder, lines, say=print):
    spec, contents = material(folder)
    with local(folder + '/answers.jsonl').open('x', encoding='utf8') as out:
        say(spec['question'])
        say('받은 이름  ' + spec['name'])
        say(contents)
        say('answer 답변 한 줄 | quit')
        for line in lines:
            if line.strip() == 'quit':
                return False
            match = re.fullmatch(r'answer\s+(.+)', line.strip())
            if match:
                event = {**spec, 'answer':match[1], 'complete':True}
                print(json.dumps(event, ensure_ascii=False), file=out)
                break
            say('answer 뒤에 답변을 적어 주세요.')
        else:
            return False
    say('기록 완료')
    return True


def answers(folder, text):
    spec, _ = material(folder)
    event = json.loads(text)
    answer = event.pop('answer', '')
    if not isinstance(answer, str) or not answer.strip() or event != {**spec, 'complete':True}:
        raise ValueError('missing answer or altered note')
    return [answer]


if __name__ == '__main__':
    if ROOT != Path.cwd() or not show(sys.argv[1], sys.stdin):
        sys.exit('미완료')
