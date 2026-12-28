import unittest

from ledger import diagnostics, fingerprint, labels, ledger, table_line
from rule import assess


def example():
    rows = []
    for key,row in labels().items():
        v = "first" if row.get("order") == "AB" else "second"
        code = dict(u="YY", n="Y", v=v, t="YYYYY")[key[0]]
        rows.append(table_line(key,code,"synthetic"))
    return "\n".join(rows)


class LedgerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = example()

    def test_maps_turn_and_order(self):
        data = ledger(self.text)
        self.assertEqual(len(labels()),152)
        self.assertEqual(assess(data, "A")["verdict"],"adopt")
        self.assertEqual(assess(data, "B")["verdict"],"keep")
        diag = diagnostics(data)
        self.assertEqual(diag["choices"]["craft"],dict(first=16,second=16))
        self.assertEqual(diag["cells"]["appeal"]["cells"],["A"] * 8)
        self.assertEqual(diag["live"]["B"]["handoff"],[16,16,16,0])
        self.assertEqual(fingerprint(data),fingerprint(ledger("\n".join(reversed(self.text.splitlines())))))

    def test_separate_stages(self):
        data = ledger(self.text.replace("| YY |", "| ?N |", 1))
        self.assertEqual(diagnostics(data)["live"]["A"]["flow"], [15,15,15,1])
        self.assertEqual(assess(data,"A")["verdict"],"hold")
        data = ledger(self.text.replace("| YYYYY |","| YNYYY |",1))
        self.assertEqual(assess(data,"A")["losses"],["x1/checks/drawing"])

    def test_missing_mismatched_duplicate_and_incomplete(self):
        a = self.text.splitlines()[0]
        for edit in ("", a+"\n"+a, a+"\n "+a, a+"\n"+a[1:],
                     a.replace("u01","u02"),a.replace("390","1440"),
                     a.replace("YY","Y"),a.replace("synthetic",""),a.replace("YY","Yn")):
            self.assertNotEqual(edit,a)
            with self.assertRaises(ValueError):
                ledger(self.text.replace(a,edit,1))
        for k,v in (("n01","YY"),("v03","A"),("tx1A","YYYY")):
            with self.assertRaises(ValueError):
                table_line(k,v,"synthetic")


if __name__ == "__main__":
    unittest.main()
