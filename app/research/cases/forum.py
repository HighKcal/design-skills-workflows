"""Reference output for the two-window forum tasks. Does not import or run any of the four apps."""
from dataclasses import dataclass, replace
import json

from lab import ROOT, check

REQUEST = ROOT / "runs/0012/frozen/brief/request.md"
CHANGES = {1: ("이현우", "모퉁이 독립책방"), 4: ("서도영", "골목문화연구소 기획실")}
ROUTES = ("2p3k4p5k1p", "4k", "4p", "1xnyop", "b4rk", "2pb4rk", "b2rp", "b4rp",
          "b1xnyorp", "1xnyop2p1k", "4k4xnyok2p4p", "2pb4krk", "1xknykop", "4xnyopb2rk4k")
FAULTS = ("select", "forget", "empty-name", "empty-org", "type-name", "type-org",
          "reset", "loadchosen", "loadedit", "lose", "whileblack", "whileempty",
          "keynext", "clicknext", "mix", "oldorg", "otheredit", "loadoriginal")


def roster(request=REQUEST):
    people = [tuple(field.strip() for field in line.split("|")[1:-1])
              for line in request.read_text().splitlines() if line.startswith("| ")][2:]
    check(len(people) == 5 and all(len(row) == 3 and all(row) for row in people),
          "Check the five people, affiliations and private notes")
    return tuple(people)


@dataclass(frozen=True)
class Rehearsal:
    directory: tuple
    card: tuple
    value: tuple
    speaker: int = 1
    preparing: int = 1
    black: bool = False

    @property
    def audience(self):
        return None if self.black else self.card

    def step(self, action, original, fault):
        if action in "12345":
            who = int(action)
            value = (original if fault == "forget" else self.directory)[who - 1]
            return replace(self, preparing=who, value=value, card=value if fault == "select" else self.card)
        if action in "xnyo":
            key = 0 if action in "xn" else 1
            value = list(self.value)
            value[key] = "" if action in "xy" else CHANGES[self.preparing][key]
            bug = {"x": "empty-name", "n": "type-name", "y": "empty-org", "o": "type-org"}
            leak = fault == (bug[action] if self.preparing == self.speaker else "otheredit")
            return replace(self, value=tuple(value), card=tuple(value) if leak else self.card)
        if action == "b":
            return replace(self, black=True)
        if action == "r":
            return self.open_again(original, fault)
        check(action in "pk", "Unknown task")
        if self.black and fault != "whileblack" or not all(self.value) and fault != "whileempty":
            return self
        who, card = self.preparing, self.value
        if (action == "k" and fault == "keynext") or (action == "p" and fault == "clicknext"):
            who = self.speaker % 5 + 1
            card = self.directory[who - 1]
        if fault == "mix" and who == 4:
            who, card = 2, self.directory[1]
        if fault == "oldorg":
            card = card[0], self.directory[who - 1][1]
        directory = list(self.directory)
        directory[who - 1] = card
        return Rehearsal(tuple(directory), card, card, who, who)

    def open_again(self, original, fault):
        card = self.card
        if fault == "reset":
            card = original[0]
        if fault == "loadoriginal":
            card = original[self.speaker - 1]
        if fault == ("loadedit" if self.speaker == self.preparing else "loadchosen"):
            card = self.value
        if fault == "lose":
            return replace(self, preparing=self.speaker, value=self.card, black=False)
        return replace(self, card=card, black=False)


def rehearse(route, fault="", people=None):
    check(not fault or fault in FAULTS, "Unknown fault")
    original = tuple(person[:2] for person in (people or roster()))
    states = [Rehearsal(original, original[0], original[0])]
    for action in route:
        states.append(states[-1].step(action, original, fault))
    return states


def cards(route, fault="", people=None):
    return [state.audience for state in rehearse(route, fault, people)]


def calibration(routes=ROUTES, faults=FAULTS):
    people = roster()
    correct = [cards(s, people=people) for s in routes]
    traces = {"ok": [() for r in routes]}
    for fault in faults:
        traces[fault] = [
            tuple(i for i, (actual, expected) in enumerate(zip(cards(route, fault, people), ideal))
                  if actual != expected)
            for route, ideal in zip(routes, correct)]
    return {
        "missedAtEnd": [f for f in faults
                        if not any(len(s) in wrong for s, wrong in zip(routes, traces[f]))],
        "missed": [f for f in faults if not any(traces[f])],
        "distinct": len({tuple(trace) for trace in traces.values()}),
        "differences": traces,
    }


if __name__ == "__main__":
    print(json.dumps(calibration(), ensure_ascii=False))
