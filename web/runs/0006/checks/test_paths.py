"""Check that the local extractor stops on a changed attribution or excerpt."""
from copy import deepcopy
from hashlib import sha256
from unittest import TestCase, main

from paths import summarize


class VisitTests(TestCase):
    def setUp(self):
        self.docs = [s.encode() for s in ('a 가','b 나')]
        self.events = [dict(stage=-1,name='001.png',actions=['open']),dict(screen='001.png',answer='처음'),
                       dict(stage=1,name='002.png',route=['c 20 30']),dict(screen='002.png',answer='선택')]
        for i, doc in enumerate(self.docs,2):
            self.events += [
                dict(stage=2,file=True,after=i,bytes=len(doc),visible=True,sha256=sha256(doc).hexdigest()),
                dict(stage=2,name=f'{i+1:03}.png',route=[f'c {i} 2']),
            ]
        self.events += [dict(screen='004.png',answer='‘가’ “나”',filesShown=2),dict(complete=True)]
        frames = [dict(name=e['name'],stage=e['stage'],scroll=[0,0],matches=['x'],key='x')
                  for e in self.events if 'name' in e]
        self.audit = dict(frames=frames,selected=[frames[i] for i in (0,1,3)],aligned=True,
                          inspected=[dict(attempt=i,save=True) for i in (2,3)],
                          replay=dict(differences={},changed=[],pictures=4,files=2))

    def test_routes_and_receipts(self):
        self.assertEqual(summarize(self.events,self.audit,self.docs)[:5],
                         ['c 20 30','c 2 2|c 3 2','-','001,002,004','2,3'])
        for i, edits in [(4,dict(after=3)),(6,dict(visible=False)),(8,dict(answer='‘나’ “가”')),
                         (2,dict(route=['text words'])),(3,dict(screen='003.png'))]:
            altered = deepcopy(self.events)
            altered[i].update(edits)
            with self.assertRaises(ValueError):
                summarize(altered,self.audit,self.docs)
        with self.assertRaises(ValueError):
            summarize(self.events,self.audit,self.docs[::-1])


if __name__ == '__main__':
    main()
