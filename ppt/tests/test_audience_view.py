from unittest import TestCase

from tools.audience_view import channel, utterances


class AudienceViewTests(TestCase):
    def setUp(self):
        self.page = dict(notes=["Notes\n[정답은 바람] “어떤 소리인가요?” 7초 대기.\n"
                                "“다시 들어 봅시다.”\n\nSources\n위치 3, “자료 제목”"],
                         hidden=False, text=["소리의 방향"], charts=[], merges=[], objects=[],
                         pictures=[dict(name="바람", descr="풀잎이 한쪽으로 기운다."),
                                   dict(name="바람", descr="")], tables=[[["시각", "방향"]]])

    def test_channels_do_not_supply_one_another_or_other_slides(self):
        pages = [self.page, {**self.page, "notes": ["“나중에 공개할 답”"]}]
        self.assertEqual(channel(pages, 1, "voice"), ["어떤 소리인가요?", "다시 들어 봅시다."])
        self.assertEqual(channel(pages, 1, "reading"), {
            "text": ["소리의 방향"], "descriptions": ["풀잎이 한쪽으로 기운다.", ""],
            "tables": [[["시각", "방향"]]]})

    def test_voice_does_not_guess_or_fall_back_to_whole_notes(self):
        for script in ["지시와 원고 구분 불명", "“미완성", "“완성” “", "“   ”", "“겹친 “문장””"]:
            with self.subTest(script=script), self.assertRaises(ValueError):
                utterances([script])

    def test_ambiguity_and_wrong_slide_do_not_produce_a_clean_reading(self):
        for prop in [dict(charts=[{}]), dict(merges=[{}]), dict(objects=[{"hiddenBy": ["4"]}]),
                     dict(connections=[{}]), dict(hidden=True)]:
            with self.assertRaises(ValueError):
                channel([{**self.page, **prop}], 1, "reading")
        for n in [0, -1, 2]:
            with self.assertRaises(ValueError):
                channel([self.page], n, "voice")
