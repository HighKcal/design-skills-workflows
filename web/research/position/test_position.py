import unittest
from collections import Counter
from dataclasses import replace
from itertools import product

from research.position.ballot import read, line, HEADINGS
from research.position.design import schedule, verify
from research.position.measure import diagnostic, match, randomization, margins, CODES
from research.position.material import followup, invitation, ROOT


class Positions(unittest.TestCase):
    def setUp(self):
        self.tasks = schedule(83)

    def codes(self, decide):
        return {k: decide(t) for k,t in self.tasks.items()}

    def test_possible_paragraph_orders(self):
        all_tasks = [verify(schedule(i)) for i in range(256)]
        self.assertEqual(256,len({tuple(t.account for t in s.values()) for s in all_tasks}))
        self.assertEqual(1,len({tuple(replace(t, account="AB") for t in s.values()) for s in all_tasks}))
        base = all_tasks[0]
        changed = []
        for bit in range(8):
            changed += [k for k,t in all_tasks[1<<bit].items() if t!=base[k]]
            self.assertEqual(len(changed), (bit+1)*8)
        self.assertEqual(Counter(changed),Counter(list(base)))
        for invalid in (None,True,0.5,-1,256):
            with self.assertRaises(ValueError):
                schedule(invalid)

    def test_bad_rows(self):
        tasks = dict(self.tasks)
        a,b = list(tasks)[:2]
        tasks[a]=replace(tasks[b],slot=tasks[a].slot)
        with self.assertRaises(ValueError):
            verify(tasks)
        with self.assertRaises(ValueError):
            diagnostic(self.tasks,{a:'first'})
        with self.assertRaises(ValueError):
            diagnostic(self.tasks,self.codes(lambda t:'bad'))

    def test_same_physical_site(self):
        codes=self.codes(lambda t:'first' if t.display=='AB' else 'second')
        data=diagnostic(self.tasks,codes)
        self.assertEqual(data['all']['display'],(0,0,64))
        self.assertEqual(data['all']['account'],(0,0,64))
        for table in data['pairs'].values():
            self.assertEqual(table,{'stable':32})
        self.assertEqual(randomization(83,codes)['extreme'],256)

    def test_later_displayed(self):
        codes=self.codes(lambda t:'second')
        data=diagnostic(self.tasks,codes)
        self.assertEqual(data['all']['display'],(-64,-64,64))
        self.assertEqual(data['all']['account'],(0,0,64))
        self.assertEqual(data['pairs']['display'],{'later':32})
        self.assertEqual(data['pairs']['account'],{'stable':32})
        self.assertEqual(randomization(83,codes)['extreme'],256)

    def test_later_account(self):
        codes=self.codes(lambda t:t.paragraphs[1])
        data=diagnostic(self.tasks,codes)
        self.assertEqual(data['all']['display'],(0,0,64))
        self.assertEqual(data['all']['account'],(-64,-64,64))
        self.assertEqual(data['pairs']['display'],{'stable':32})
        self.assertEqual(data['pairs']['account'],{'later':32})
        permuted=randomization(83,codes)
        self.assertEqual((permuted['observed'],permuted['extreme']),(-64,2))
        self.assertEqual(permuted['ratio'],'1/128')
        self.assertEqual(permuted['histogram'][0],70)

    def test_waves_do_not_alias_the_two_orders(self):
        data=diagnostic(self.tasks,self.codes(lambda t:('second','second','first','first')[t.wave-1]))
        self.assertEqual(data['all']['display'],(0,0,64))
        self.assertEqual(data['all']['account'],(0,0,64))
        for wave in data['wave'].values():
            self.assertEqual(wave['account'],(0,0,16))

    def test_nonselection_can_change_the_mean_without_any_decisive_pair(self):
        def code(t):
            if t.panel=='appeal':
                return 'first' if t.aligned else 'weak'
            return 'tie' if t.aligned else 'second'
        data=diagnostic(self.tasks,self.codes(code))
        self.assertEqual(data['all']['account'],(32,32,64))
        self.assertEqual(data['all']['display'],(0,0,64))
        self.assertEqual(data['pairs']['account'],{'one':32})
        self.assertEqual(data['pairs']['display'],{'one':32})
        self.assertEqual(data['all']['responses'],{'weak':16,'tie':16,'first':16,'second':16})

    def test_missing_and_interference(self):
        codes=self.codes(lambda t:t.paragraphs[0])
        codes['r01']='unknown'
        self.assertIsNone(randomization(83,codes))
        self.assertEqual(diagnostic(self.tasks,codes)['all']['account'],(62,64,64))
        # A previous run's second paragraph can imitate a current instruction effect.
        previous={}
        delayed={}
        for key,task in self.tasks.items():
            delayed[key] = previous.get((task.cell,task.display),'tie')
            previous[task.cell,task.display]=task.paragraphs[1]
        self.assertEqual(diagnostic(self.tasks,delayed)['all']['account'],(32,32,64))
        self.assertEqual(randomization(83,delayed)['extreme'],2)

    def test_each_pattern_in_one_cell(self):
        rows=sorted([t for t in self.tasks.values() if t.cell==self.tasks['r01'].cell],
                    key=lambda t:(t.display,t.account))
        for codes in product(CODES,repeat=4):
            pairs=match(zip(rows,codes))['pairs']
            self.assertTrue(all(sum(group.values())==2 for group in pairs.values()))
            values=margins(zip(rows,codes))
            for name,weights in (('display',[1,1,1,1]),('account',[1,-1,-1,1])):
                alternatives=[{'first':[1],'second':[-1],'unknown':[-1,0,1]}.get(c,[0]) for c in codes]
                scores=[sum(a*b for a,b in zip(weights,nums)) for nums in product(*alternatives)]
                self.assertEqual(values[name],(min(scores),max(scores),4))

    def test_wave_drift_can_explain_direction_changes(self):
        codes=self.codes(lambda t:'first' if (t.wave in (1,4))==(t.display=='AB') else 'second')
        data=diagnostic(self.tasks,codes)
        for field in ('display','account'):
            self.assertEqual(data['all'][field],(0,0,64))
        self.assertEqual(data['pairs']['account'],{'stable':32})
        self.assertEqual(data['pairs']['display'],{'earlier':16,'later':16})

    def test_registered_schedule_matches_every_record(self):
        rows=[line(k,t,HEADINGS[t.paragraphs],'first','first','left and right') for k,t in self.tasks.items()]
        body='\n'.join(rows)
        codes,counts=read(body,83)
        self.assertEqual(codes,self.codes(lambda t:'first'))
        self.assertEqual(counts,{'as assigned':64})
        self.assertEqual(read(body.replace('first | first','first | unknown'),83)[0]['r01'],'unknown')
        for bad in (body.split('\n',1)[1],body+'\n'+rows[0], body.replace('first | first','first | second')):
            with self.assertRaises(ValueError):
                read(bad,83)
        with self.assertRaises(ValueError):
            read(body,84)

    def test_material_does_not_announce_order(self):
        for key,t in self.tasks.items():
            reverse=replace(t,account=t.account[::-1])
            self.assertEqual(invitation(key,t,ROOT,'trial'),invitation(key,reverse,ROOT,'trial'))
            aligned=next(x for x in [t,reverse] if x.aligned)
            other=next(x for x in [t,reverse] if not x.aligned)
            self.assertEqual(followup(aligned).replace('같은 순서로','반대 순서로'),followup(other))


if __name__ == '__main__':
    unittest.main()
