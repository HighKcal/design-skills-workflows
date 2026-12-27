"""Differential tests. This second model advances a two-ball countdown."""
from collections import deque
import unittest
from research.cases.rally import Y, B, trace, check, CASES


def game(script, fault=""):
    sides, pts, turn, left_in_turn, won, screen = [Y, B], {Y: 0, B: 0}, B, 2, "-", "P"
    previous = None
    for key in "I" + "".join(script.split()):
        if key in "PW":
            screen = key
            if fault == "lost_undo" or (fault == "lost_active" and won == "-"):
                previous = None
            if fault == "reset":
                pts = {Y: 0, B: 0}
        if key == "U" and previous:
            old_sides, old_pts, old_turn, left_in_turn, old_won = previous
            if fault == "undo_leader" and pts[Y] != pts[B]:
                pts[max(pts, key=pts.get)] -= 1
            else:
                pts = old_pts
            if fault != "sticky_turn":
                turn = old_turn
            if fault != "sticky_seats":
                sides = old_sides
            if fault != "sticky_win":
                won = old_won
            previous = None
        if key in "LR":
            if won == "-" or fault in ("ignored_in_history", "play_on"):
                previous = (sides[:], pts.copy(), turn, left_in_turn, won)
            if won == "-" or fault == "play_on":
                p = ([Y, B] if fault == "fixed" else sides)[key == "R"]
                pts[p] += 1
                hi, lo = max(pts.values()), min(pts.values())
                change = pts[p] == 5 and sides[0] == Y
                if fault == "sum5":
                    change = hi + lo == 5
                if fault == "only_y":
                    change = p == Y and pts[p] == 5
                if fault == "repeat5":
                    change = pts[p] == 5
                if fault == "skip_54":
                    change = change and lo < 4
                if change:
                    sides.reverse()
                    if fault == "serve_by_seat":
                        turn = Y if turn == B else B
                left_in_turn -= 1
                if fault == "per_player":
                    left_in_turn = pts[p] % 2
                if fault == "early_deuce" and hi >= 10:
                    left_in_turn = 0
                if left_in_turn == 0:
                    turn = Y if turn == B else B
                    left_in_turn = 1 if lo >= 10 and fault != "two_always" else 2
                win = hi >= 11 and hi - lo >= 2
                if fault == "first11":
                    win = hi >= 11
                if fault == "only11":
                    win = win and hi == 11
                if fault == "only2":
                    win = win and hi - lo == 2
                if fault == "cap12":
                    win = win or hi >= 12
                if win:
                    won = p
        l, r = sides
        yield f"{key} {screen} {l} {pts[l]} {r} {pts[r]} {turn} {won}"


class JudgeTests(unittest.TestCase):
    def test_examples(self):
        for s in [*CASES.values(), "LR"*60+"RR", "LLWRPU", "RLRLLRWRU"]:
            check(s, game(s))

    def test_reachable(self):
        # One witness per reachable ordered score pair, both next taps and undo.
        todo, seen = deque([""]), set()
        while todo:
            s = todo.popleft()
            _, _, l, a, r, b, _, win = list(game(s))[-1].split()
            pts = {l: int(a), r: int(b)}
            key = pts[Y], pts[B]
            if key in seen or max(key) > 14:
                continue
            seen.add(key)
            for k in "LR":
                attempt = s + k + "WU"
                check(attempt, game(attempt))
                if win == "-":
                    todo.append(s + k)
        expected = {(a,b) for a in range(15) for b in range(15)
                    if max(a,b) <= 11 or abs(a-b) <= 2}
        self.assertEqual(seen, expected)
        self.assertEqual(len(seen), 159)

    def test_reject(self):
        rows = list(game("L"))
        for broken in ([], rows[:-1], rows + [""], rows[::-1],
                       [rows[0], "L P 유자 1 밤톨 0 - -"]):
            with self.assertRaises(ValueError):
                check("L", broken)
        with self.assertRaises(ValueError):
            list(trace("LX"))

    def test_faults(self):
        first = []
        for fault in ("fixed sum5 only_y repeat5 sticky_seats serve_by_seat "
                      "per_player early_deuce two_always first11 only11 only2 "
                      "cap12 sticky_win play_on ignored_in_history lost_undo reset "
                      "skip_54 undo_leader lost_active sticky_turn").split():
            caught = []
            for label, s in CASES.items():
                try:
                    check(s, game(s, fault))
                except ValueError:
                    caught.append(label)
            self.assertTrue(caught, fault)
            first.append(caught[0])
        self.assertEqual([sum(k <= label for k in first) for label in "BCD"], [19, 20, 22])

    def test_last_point_cannot_be_read_from_the_score(self):
        lr, rl = (list(trace(s)) for s in ["LRU", "RLU"])
        self.assertEqual(lr[2][1:], rl[2][1:])
        self.assertEqual(lr[3], "U P 유자 1 밤톨 0 밤톨 -")
        self.assertEqual(rl[3], "U P 유자 0 밤톨 1 밤톨 -")
        with self.assertRaises(ValueError):
            check("LRU", lr[:3] + rl[3:])

    def test_exchange_follows_the_fifth_point(self):
        script = "LLRLRRLLWURRRP"
        rows = list(trace(script))
        self.assertEqual(rows[7:], [
            "L P 유자 4 밤톨 3 유자 -",
            "L P 밤톨 3 유자 5 밤톨 -",
            "W W 밤톨 3 유자 5 밤톨 -",
            "U W 유자 4 밤톨 3 유자 -",
            "R W 유자 4 밤톨 4 밤톨 -",
            "R W 밤톨 5 유자 4 밤톨 -",
            "R W 밤톨 5 유자 5 유자 -",
            "P P 밤톨 5 유자 5 유자 -",
        ])
        check(script, game(script))


if __name__ == "__main__":
    unittest.main()
