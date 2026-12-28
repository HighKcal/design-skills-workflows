from collections import Counter
from copy import deepcopy
from hashlib import sha256
from unittest import TestCase, main

from reading import assignments, check_visit, receipt_id, compare_votes

note = b"synthetic test"
plan = {"stages":[{"mode":m} for m in ("look","use","receive","first")]}
events = [
    dict(stage=-1,actions=["open"],name="001.png"),
    dict(stage=0,answer="a",screen="001.png"),
    dict(stage=1,actions=["c"],route=["c 14 18"],name="002.png"),
    dict(stage=1,answer="b",screen="002.png"),
    dict(stage=2,attempt=2,action="c"),
    dict(stage=2,after=2,file=True,visible=True,bytes=len(note),sha256=sha256(note).hexdigest()),
    dict(stage=2,actions=["c"],route=["c 11 18"],name="003.png"),
    dict(stage=2,answer="c",screen="003.png",filesShown=1),
    dict(stage=3,answer="d",screen="001.png"),
    dict(complete=True),
]


class Readings(TestCase):
    def test_link_across_widths_and_turns(self):
        jobs = assignments()
        links = Counter(receipt_id(r) for k,r in jobs.items() if k.startswith("u"))
        self.assertEqual(links, {k:4 for k in jobs if k.startswith("n")})

    def test_different_missing_late_multiple_and_unconnected(self):
        self.assertEqual(check_visit(events,plan,note)["match"],"same")
        self.assertEqual(check_visit(events,plan,note[::-1])["match"],"different")
        trial = deepcopy(events)
        trial[5]['after']=3
        self.assertEqual(check_visit(trial,plan,note)["match"],"unseen")
        got = trial.pop(5)
        trial[6]["filesShown"] = 0
        self.assertEqual(check_visit(trial,plan,note)["match"],"missing")
        trial.insert(-1,{**got,"visible":False})
        self.assertEqual(check_visit(trial,plan,note)["match"],"unseen")
        trial.insert(-1,{**got,"visible":False})
        self.assertEqual(check_visit(trial,plan,note)["match"],"multiple")

    def test_cannot_change_a_choice_in_the_table(self):
        raw = {k:"first" for k in assignments() if k.startswith("v")}
        raw["v01"]="unknown"
        compare_votes(dict(raw),raw)
        with self.assertRaises(AssertionError):
            compare_votes({**raw,"v01":"first"},raw)

    def test_attempt_order_is_independent_of_the_digest(self):
        def reason(trial):
            return check_visit(trial,plan,note)["match"]
        for kind in ("early","late","sequence","duplicate","verb","missing","no-click"):
            t=deepcopy(events)
            if kind=="early":
                t[4],t[5]=t[5],t[4]
            if kind=="late":
                t[7]["filesShown"]=0
                t.insert(-1,t.pop(5))
            if kind=="sequence":
                t[4]["attempt"]=t[5]["after"]=999
            if kind=="duplicate":
                t.insert(5,t[4])
            if kind=="verb":
                t[6]["route"]=["show"]
            if kind=="missing":
                t[6]["route"]=[None]
            if kind=="no-click":
                t[6].update(actions=["show"],route=["show"])
            self.assertEqual(reason(t),"unlinked",kind)

    def test_answer_order_and_current_view(self):
        for i,k,v in [(3,'stage',2),(5,'visible',False),(8,'screen','002.png'),
                      (7,'screen','001.png'),(6,'name','002.png'),(7,'answer',' ')]:
            trial=deepcopy(events)
            trial[i][k]=v
            with self.assertRaises(AssertionError):
                check_visit(trial,plan,note)


if __name__ == "__main__":
    main()
