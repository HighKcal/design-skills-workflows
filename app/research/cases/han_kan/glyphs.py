"""Exercise fixed synthetic labels. Probe ink only in disposable offscreen windows."""
import argparse
import json
import subprocess
from collections import Counter
from pathlib import Path

from PySide6.QtGui import QGuiApplication, QInputMethodEvent

from lab import ROOT, check
from research.qt_letters import probe, query
from research.qt_pair import session, wait

APP = Path("examples/han-kan/Main.qml")
SIZE = [1120, 720]
SPEAKER = ["서도윤", "낮은담 건축사사무소"]
SEND = ({"key": "F5"}, {"click": [919, 452]})
SETS = {
    'blank': {
        'empty': '', 'space': ' ', 'nobreak': '\xa0', 'ideographic': '\u3000',
        'nnbsp': '\u202f', 'zwsp': '\u200b', 'zwnj': '\u200c', 'zwj': '\u200d',
        'cgj': '\u034f', 'shy': '\u00ad', 'mvs': '\u180e', 'fvs': '\u180b',
        'vs16': '\ufe0f', 'ivs': '\U000e0100', 'tag': '\U000e0061', 'bom': '\ufeff',
        'lrm': '\u200e', 'rlm': '\u200f', 'bidi': '\u2066\u2069', 'wordjoiner': '\u2060',
        'hangul': '\u3164', 'leading': '\u115f', 'vowel': '\u1160', 'halfwidth': '\uffa0',
        'fillers': '\u115f\u1160', 'braille': '\u2800', 'khmer': '\u17b4\u17b5',
        'egyFull': '\U00013441', 'egyHalf': '\U00013442', 'object': '\ufffc',
        'mixed': ' \u3164\u00ad\u200d\u2800\ufe0f\U000e0100\u00a0',
    },
    'fragment': {
        'acute': '\u0301', 'spacingMark': '\u093f', 'virama': '\u094d',
        'arabicVowel': '\u064e', 'marks': '\u0301\u20dd', 'filledMark': '\u3164\u0301',
        'formatShown': '\u0601'
    },
    'accept': {
        'mononym': '온', 'jamo': 'ㄲ', 'composed': '라온', 'decomposed': '라온',
        'oldJamo': 'ᄂ\u1160', 'hanIVS': '葛\U000e0100', 'nonBMP': '𠮷',
        'accent': 'E\u0301vi', 'apostrophe': 'L’o-Na', 'case': 'de RiM',
        'spaceInside': '가\u00a0나', 'outerSpaces': '  柳  ', 'spaces': '두  겹',
        'arabic': 'رَنا', 'persian': 'نی\u200cنو', 'indic': 'क्\u200dष', 'thai': 'แก้ว',
        'greek': 'Θέα', 'hebrew': 'שָׁלוֹם', 'latinCgj': 'a\u034f\u0301',
        'brailleDots': '\u2801\u2800\u2803', 'digits': '０７', 'punctuation': '?!',
        'symbol': '∅', 'variation': '♥️', 'emoji': '👩\u200d🎨',
        'markup': '<b></b>', 'bidiPair': '\u2066Li\u2069', 'wideLatin': 'Atelier de Lune',
        'ordered': '\u3164서\u200b'
    },
    'layout': {
        'leadingOverrun': '\u3164'*80+'가', 'trailingOverrun': '나'+'\u2800'*80,
        'tooWide': '다'*46, 'lineSeparator': '라\u2028마', 'paragraph': '바\u2029사',
        'tab': '아\t자', 'newline': '차\n카',
    },
    'uncertain': {
        'pua': '\ue111', 'replacement': '\ufffd', 'onePoint': '.',
        'unknown': '\U00037889', 'smallAcute': '´', 'spaceWithMark': ' \u0301',
    },
    'edge': {
        'organization': '모퉁이책방 부설 문화연구원', 'old': '낮은담 건축사사무소',
        'thin': 'i'*32, 'nfc': '나래', 'nfd': '나래', 'starts': '    고', 'ending': '고    ',
        'mono': 'F', 'inj': '<i>리</i>', 'rtl': 'كريم', 'family': '김서윤 이도연',
        'about': '지안법률사무소 부설 작은그림자기록회', 'korean': '윤조한아름',
        'hi': '김'+'\u0301'*22, 'short': '@', 'lig': 'ﬃ', 'symbolic': '＊',
        'syllable': '가', 'dotted': '∙', 'bracket': '이현', 'hangul': '한글',
        'town': 'Town Press Office', 'noWrap': '가\r나',
    },
}


def cases():
    for group, items in SETS.items():
        for name, value in items.items():
            yield group, f"{group}/{name}", value


def enter(pair, slot, value):
    for key in (["CTRL+2", "F3", "TAB"] if slot else ["CTRL+2", "F3"]):
        pair.act({"key": key}, 30)
    field = QGuiApplication.focusObject()
    check(pair.accepts_text() and field.property("selectedText") == field.property("text")
          and field.property("isName") == (slot == 0),
          "Wrong selection before replacement")
    if not value:
        pair.act({"key": "BACKSPACE"}, 16)
    elif value.isprintable():
        pair.act({"text": value}, 16)
    else:
        # Only these fixed test cases bypass the printable-input limit.
        # A leading BOM alone was lost on the round trip through PySide.
        event = QInputMethodEvent("", [])
        prefix = "a" if value == "\ufeff" else ""
        event.setCommitString(prefix + value)
        check(event.commitString() == prefix + value, "Input changed before dispatch")
        QGuiApplication.sendEvent(pair.editor, event)
        check(event.isAccepted(), "Input ignored")
        wait(16)
        if prefix:
            pair.act({"key": "HOME"}, 12)
            pair.act({"key": "DELETE"}, 12)
    wait(42)
    check(field.property("text") == value, "Input changed during replacement")


def labels(win):
    return [item["text"] for item in query(win) if item["shown"]]


def try_send(slot, action):
    results = {}
    with session(APP, SIZE) as pair:
        base = pair.sample()[0]["output"]
        for group, name, value in cases():
            enter(pair, slot, value)
            row = pair.sample()[0]
            check(row["output"] == base and not row["frames"], f"Early change at {name}")
            allowed = pair.editor.property("allowed")
            pair.act(action, 84)
            row = pair.sample()[0]
            sent = row["output"] != base
            check(sent == allowed, f"Button state at {name}")
            check(row["frames"] == ([row["output"]] if sent else []), f"Frames at {name}")
            if group in ("blank", "fragment", "layout", "accept"):
                check(sent == (group == "accept"), f"Unexpected result at {name}")
            check(name not in results, f"Duplicate case {name}")
            results[name] = row["output"] if sent else None
            if sent:
                expected = SPEAKER.copy()
                expected[slot] = value
                check(labels(pair.output) == ["한 칸의 도시", *expected], f"Text at {name}")
                pair.act({"key": "CTRL+1"}, 30)
                pair.act({"key": "F5"}, 84)
                check(pair.sample()[0]["output"] == base, f"Return after {name}")
            else:
                check(labels(pair.output) == ["한 칸의 도시", "이현", "모퉁이책방"],
                      f"Rejected text at {name}")
    return results


def two_orders(line):
    def fresh(start):
        command = ["bash", "research/env.sh", "qt", "-m", "research.cases.han_kan.glyphs",
                   line, "--start", start]
        return json.loads(subprocess.check_output(command, text=True, timeout=310))

    key, mouse_after = fresh("key")
    mouse, key_after = fresh("click")
    check(len(key) == 104 and key.keys() == key_after.keys(), "Check the case list")
    check(key == mouse and key_after == mouse_after, "Input routes differ at the same position")
    check(all(bool(key[k]) == bool(key_after[k]) for k in key), "Acceptance changed on repeat")
    print(line, "changed pixels in reopened windows", [k for k in key if key[k] != key_after[k]],
          flush=True)
    return key


def run(line):
    slot = int(line == "office")
    first = two_orders(line)
    sent = Counter()
    edges = []
    for group, name, value in cases():
        if first[name] is None:
            continue
        with session(APP, SIZE, observe=False) as test:
            enter(test, slot, value)
            test.act(SEND[0], 90)
            # Each window gets exactly one intervention, after its final input.
            result = probe(test.output, value, expected=first[name], ms=45)
            check(result["pixels"] > 0 and result["sameGeometry"] and
                  not result["label"]["truncated"], f"Missing text at {name}")
            left, _, right, _ = result["bounds"]
            check(0 < left < right < 516, f"Outside the text area at {name}")
            edges.append(right)
            sent[group] += 1
    print(line, len(first), "× 2 routes × 2 window positions",
          dict(sent), len(edges), "fresh windows", max(edges), "right edge, exclusive")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("line", choices=["name", "office"])
    parser.add_argument("--start", choices=["key", "click"], help=argparse.SUPPRESS)
    args = parser.parse_args()
    check(Path.cwd() == ROOT, "Run from app/")
    if args.start:
        order = SEND if args.start == "key" else reversed(SEND)
        print(json.dumps([try_send(int(args.line == "office"), action) for action in order]))
    else:
        run(args.line)
