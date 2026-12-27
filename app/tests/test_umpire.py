import unittest

from research.cases.umpire import GAMES, POINTS, SCREENS, prediction, read_state, scenarios
from research.flutter.scenario import plan


def sample():
    def box(text, x, y):
        return {"text": text, "rect": [x, y, 72, 42], "exceeded": False}

    def player(label, left):
        return dict(label=label, merged=False, hidden=False,
                    logicalRect=[left, 86, 161, 530], actions=["tap"])

    return dict(size=[360, 760],
                boxes=[box("밤톨 서브", 40, 5), box("밤톨", 42, 160), box("3", 43, 310),
                       box("유자", 227, 160), box("5", 228, 310)],
                semantics=[player("왼쪽 밤톨, 3점, 다음 서브", 14), player("오른쪽, 유자, 5점", 185)])


class UmpireTest(unittest.TestCase):
    def test_equivalent_stages(self):
        items = scenarios(POINTS)
        self.assertEqual((len(GAMES), len(items)), (7, 11))
        frames = {key: plan(360, 760, 1, actions)[1] for key, actions in items.items()}
        self.assertEqual(sum(map(len, frames.values())), 115)
        self.assertEqual([frames[n[0]][n]["size"] for n in SCREENS],
                         [[360, 760]] * 3 + [[864, 640]] * 2 + [[360, 760]] * 2 + [[864, 640]])
        for name in ("held", "cancel", "early", "settled"):
            self.assertEqual(list(frames[name]), ["before", "ms16", "ms100", "ms300", "ms900", "after"])
        for y in (709, 710, 711):
            actions = prediction(y)
            self.assertEqual(list(plan(360, 760, 1, actions)[1]), ["question", "undo", "corrected"])
            first = actions.index({"shot": "question"})
            self.assertEqual(actions[first + 1], {"tap": [180, y]})
            stop = items["A"].index({"shot": "A22"})
            self.assertEqual(actions[:first], [a for a in items["A"][:stop] if "shot" not in a])

    def test_lanes_are_geometric(self):
        for key in ("boxes", "semantics"):
            data = sample()
            data[key].reverse()
            self.assertEqual(read_state(data), "P 밤톨 3 유자 5 밤톨 -")

    def test_broken_or_hidden_data(self):
        for key, index, change in [
            ("boxes", 2, {"text": "13"}), ("boxes", 3, {"exceeded": True}),
            ("boxes", 0, {"text": "유자 서브"}), ("boxes", 0, {"text": "밤톨 승리"}),
            ("boxes", 4, {"rect": [65, 310, 72, 42]}), ("boxes", 0, {"rect": [310, 10, 60, 22]}),
            ("semantics", 1, {"hidden": True}), ("semantics", 0, {"actions": []}),
            ("semantics", 1, {"label": "오른쪽, 유자, 5점, 다음 서브"}),
        ]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                data = sample()
                data[key][index].update(change)
                read_state(data)
