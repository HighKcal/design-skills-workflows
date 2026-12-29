"""Recover exactly the registered grades, with all original answers intact."""
from hashlib import sha256
import unittest

from ledger import COLUMNS, classify, describe, layout, line, read_table, verify_bytes
from test_rule import make


def fixture():
    records, _ = make()
    lines = [COLUMNS]
    for ident in layout():
        if ident[0] == "t":
            code, answers = "YYYYYY", []
        elif ident[0] == "v":
            choice, code = records[ident]
            answers = ["보인 것\t·|", choice + " 첫 줄\n둘째 줄"]
        elif ident[0] == "u":
            code, answers = "YY", ["look", "use", "receive"]
        else:
            code, answers = "Y", ["파일"]
        lines.append(line(ident, code, "확인", answers))
    return "\n".join(lines) + "\n"


class Ledger(unittest.TestCase):
    def test_decode(self):
        source = fixture()
        self.assertEqual(read_table(source), make())
        self.assertEqual(classify("v01", "wrong", ["설명", "오른쪽. 이유"]), ["오른쪽", "wrong"])
        self.assertEqual(classify("v01", "ok", ["설명", "왼쪽의 글"]), ["보류", "ok"])
        self.assertEqual(classify("u01", "Y?", ["처음", "하나", None]), [True, None])
        self.assertEqual(classify("n01", "?", [None]), None)
        self.assertRaises(ValueError, classify, "n01", "N", [None])

    def test_binding(self):
        source = fixture()
        self.assertEqual(len(source.split("\n")), 122)
        raw = source.encode()
        md = f"관찰표 SHA-256 `{sha256(raw).hexdigest()}`"
        verify_bytes(raw, md)
        self.assertRaises(ValueError, verify_bytes, raw + b"\n", md)
        self.assertRaises(ValueError, verify_bytes, raw, md + "\n" + md)
        lines = source.split("\n")
        wrong = source.replace(describe(layout()["n01"]), "?", 1)
        for text in (wrong, source + lines[2], source.replace("v01", "v02", 1),
                     source.replace("\t확인\t", "\t\t", 1), source.replace('"look", ', "", 1)):
            self.assertRaises(ValueError, read_table, text)


if __name__ == "__main__":
    unittest.main()
