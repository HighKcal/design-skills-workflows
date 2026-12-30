import unittest

from tools.rehearse import cue, schedule


def page(number, notes, hidden=False):
    return {"number": number, "notes": [notes], "hidden": hidden}


class RehearsalTests(unittest.TestCase):
    def test_only_speech_and_timed_actions(self):
        info = cue("Notes\n[0:00~1:10] “산은 어디 있나요?” [먼저 5초 기다린다.]\n"
                   "[손짓한다.] “여기요.”\n\nSources\n“이 문장은 출처다.” [22초]")
        self.assertEqual(info["seconds"], 70)
        self.assertEqual(info["syllables"], 10)
        self.assertEqual(info["marked_pauses"], [5])
        self.assertEqual(info["untimed_directions"], ["손짓한다."])

    def test_host_silence_is_explicit_and_reserves_the_audience_turn(self):
        pages = [page(1, "[0:00~0:03] “주세요.”"),
                 page(2, "[0:03~0:05] [진행자 침묵] [2초 왼쪽 객석을 기다린다.] [넘긴다.]"),
                 page(3, "[0:05~0:07] [진행자 침묵] [3초 오른쪽 응답]"),
                 page(4, "[0:07~0:09] “끝!”")]
        result = schedule(pages, [3.5, 5])
        self.assertEqual(result["syllables"], 4)
        self.assertEqual(result["pause_seconds"], 5)
        self.assertEqual(result["slides"][1]["untimed_directions"], ["넘긴다."])
        self.assertEqual(result["slides"][1]["margin_seconds"], [0, 0])
        self.assertEqual(result["slides"][2]["margin_seconds"], [-1, -1])

    def test_missing_or_ambiguous_host_lines_are_not_silence(self):
        for text in ("[2초 응답]", "[진행자 침묵]", "[진행자 침묵] [0초 대기]",
                     "[진행자 침묵] [2초 응답] “출발!”", "“출발!” [진행자 침묵] [2초 대기]",
                     "[진행자 침묵] [진행자 침묵] [2초 응답]", "[진행자 침묵] [1초 응답] 기타"):
            with self.subTest(text=text), self.assertRaises(ValueError):
                cue("[0:00~0:02] " + text)

    def test_local_overrun_can_hide_in_a_positive_total(self):
        pages = [page(1, "[0:00-0:04] “하나둘셋” [3초 대기]"),
                 page(2, "상영 안 함", True), page(3, "[0:04–0:24] “다섯”")]
        result = schedule(pages, [2, 4], extra=[1, 1])
        self.assertEqual(result["hidden"], [2])
        self.assertEqual(result["syllables"], 6)
        self.assertEqual(result["slides"][0]["margin_seconds"], [-2, -1])
        self.assertEqual(result["unallocated_seconds"], [16, 17.5])

    def test_unsupported_script_is_explicit(self):
        for text in ["시간표 없는 원고", "“미답”", "[1:00~0:59] “말”", "[0:00~0:60] “말”",
                     "[0:00~1:00] 말", "[0:00~1:00] “말” 추가", "[0:00~1:00] [대기]",
                     "[0:00~1:00] “높이 35ft”", "[0:00~1:00] “말” [2초 또는 5초]",
                     "[0:00~1:00] “말” [2.5초]", "[0:00~1:00] “말” [2 ~ 3초]",
                     "[0:00~1:00] “말” [1분]", "[0:00~1:00] “말” [선택 “응답”]"]:
            with self.subTest(text=text), self.assertRaises(ValueError):
                cue(text)

    def test_require_consistent_inputs(self):
        pages = [page(1, "[0:00~0:10] “음”")]
        for rates, extra in [([], None), ([float("nan")], None), ([0], None),
                             ([1], []), ([1], [-1]), ([1], [float("inf")])]:
            with self.subTest(rates=rates, extra=extra), self.assertRaises(ValueError):
                schedule(pages, rates, extra)
        for second in ["[0:09~0:11] “겹침”", "[0:11~0:15] “틈”"]:
            with self.assertRaisesRegex(ValueError, "2장"):
                schedule([*pages, page(2, second)], [1])
        with self.assertRaisesRegex(ValueError, "없음"):
            schedule([page(1, "", hidden=True)], [1])
