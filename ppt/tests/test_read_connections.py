"""Connections must be read from the stored marks, not shape names or XML order."""
import unittest

from tests.test_inspector_details import report, shape


def page(body):
    return report(body)["slides"][0]


def line(left='id="4" idx="3"', right='id="8" idx="1"', marks='<a:tailEnd type="triangle"/>'):
    anchor = ''.join(f'<a:{kind} {attrs}/>' for kind, attrs in (("stCxn", left), ("endCxn", right)) if attrs)
    return (f'<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="31" name="선분"/>'
            f'<p:cNvCxnSpPr>{anchor}</p:cNvCxnSpPr></p:nvCxnSpPr>'
            f'<p:spPr><a:ln>{marks}</a:ln></p:spPr></p:cxnSp>')


class ConnectionsTests(unittest.TestCase):
    def setUp(self):
        self.begin = shape(4, 'body', '출발')
        self.end = shape(8, 'body', '목적지')
        self.nodes = self.end + self.begin

    def test_forward_reference_to_shapes_in_opposite_order(self):
        connection = page(line() + self.nodes)["connections"][0]
        self.assertEqual(connection["start"], dict(id="4", label="출발", site="3", kind="shape", mark=None))
        self.assertEqual(connection["end"], dict(id="8", label="목적지", site="1", kind="shape", mark="triangle"))

    def test_distinguish_sides_even_with_identical_labels_and_text(self):
        first = page(self.nodes + line())
        last = page(self.nodes + line(marks='<a:headEnd type="triangle"/>'))
        self.assertEqual(first["text"], last["text"])
        self.assertEqual(first["objects"], last["objects"])
        self.assertEqual(last["connections"][0]["start"]["mark"], "triangle")
        self.assertIsNone(last["connections"][0]["end"]["mark"])
        self.assertNotEqual(first["connections"], last["connections"])

    def test_undecorated_double_and_nondirectional_line_ends(self):
        for start, end in [("none", "none"), ("arrow", "arrow"), ("oval", "diamond")]:
            marks = f'<a:headEnd type="{start}"/><a:tailEnd type="{end}"/>'
            with self.subTest(marks=marks):
                data = page(line(marks=marks) + self.nodes)["connections"][0]
                self.assertEqual((data["start"]["mark"], data["end"]["mark"]), (start, end))

    def test_group_hidden_behind_connection(self):
        nested = '<p:grpSp><p:nvGrpSpPr><p:cNvPr id="62" hidden="1"/></p:nvGrpSpPr>' + self.end + '</p:grpSp>'
        data = page(line() + nested + self.begin)["connections"][0]
        self.assertEqual(data["end"]["hiddenBy"], ["62"])

    def test_ambiguous_missing_or_detached_end_is_not_labelled_by_proximity(self):
        for fragment in [line(right="") + self.nodes, line() + self.nodes + self.end,
                         line(right='id="9" idx="1"') + self.nodes, line(right='id="8"') + self.nodes]:
            with self.subTest(fragment=fragment[:40]):
                data = page(fragment)
                self.assertNotIn("label", data["connections"][0]["end"])
                self.assertIn("연결점", " ".join(data["warnings"]))

    def test_duplicate_marks_are_ambiguous(self):
        data = page(line(marks='<a:headEnd type="oval"/><a:headEnd type="arrow"/>') + self.nodes)
        self.assertIsNone(data["connections"][0]["start"]["mark"])
        self.assertIn("중복", " ".join(data["warnings"]))
