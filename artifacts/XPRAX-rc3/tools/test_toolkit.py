import copy
import unittest
from policy_gate import check
from pilot_analysis import template, report, ELEMENTS


def valid_action():
    return {'action_id':'ACT-01','action':'Sandbox test','screening_complete':True,
            'constraints':[{'id':'C1','status':'pass','basis':'synthetic check'}],
            'resource_feasibility':'pass','resource_feasibility_basis':'synthetic capacity',
            'binding_compensation':'not_applicable','binding_compensation_basis':'no binding threshold in vignette',
            'feasibility':'feasible','recommendation':'direct','readiness':'sufficient_for_named_action',
            'authorization_route':'existing_policy','authorization_status':'granted','authorization_basis':'synthetic policy',
            'execution_state':'approved_for_execution','requires_prospective_criteria':True,'criteria_refs':['V1']}

class GateTests(unittest.TestCase):
    def test_valid(self): self.assertTrue(check(valid_action())['structurally_consistent'])
    def test_known_fail_dominates_unknown(self):
        a=valid_action(); a['constraints']=[{'id':'a','status':'fail','basis':'x'},{'id':'b','status':'unknown','basis':'y'}]
        self.assertEqual(check(a)['expected_feasibility'],'infeasible'); self.assertFalse(check(a)['structurally_consistent'])
    def test_unknown(self):
        a=valid_action(); a['constraints'][0]['status']='unknown'; self.assertEqual(check(a)['expected_feasibility'],'undetermined'); self.assertFalse(check(a)['structurally_consistent'])
    def test_empty_not_screened(self):
        a=valid_action(); a['constraints']=[]; a['screening_complete']=False; self.assertEqual(check(a)['expected_feasibility'],'undetermined')
    def test_pending_auth(self):
        a=valid_action(); a['authorization_status']='pending'; self.assertFalse(check(a)['structurally_consistent'])
    def test_conditional_not_execution(self):
        a=valid_action(); a.update(recommendation='conditional',conditions=['verify further']); self.assertFalse(check(a)['structurally_consistent']); a['execution_state']='not_started'; self.assertTrue(check(a)['structurally_consistent'])
    def test_binding_constraint(self):
        a=valid_action(); a['binding_compensation']='fail'; self.assertEqual(check(a)['expected_feasibility'],'infeasible')
    def test_no_criteria(self):
        a=valid_action(); a['criteria_refs']=[]; self.assertFalse(check(a)['structurally_consistent'])
    def test_no_basis(self):
        a=valid_action(); a['resource_feasibility_basis']=''; self.assertFalse(check(a)['structurally_consistent'])
    def test_human_resolution(self):
        a=valid_action(); a.update(authorization_route='human_resolution_required',authorization_status='not_required'); self.assertFalse(check(a)['structurally_consistent'])

class PilotTests(unittest.TestCase):
    def test_empty(self):
        r=report(template()); self.assertEqual(r['status'],'not_run'); self.assertIsNone(r['candidate_numeric_checks']); self.assertIsNone(r['semantic_elements']['rate']); self.assertEqual(r['critical']['unscored'],64)
    def test_assignments(self):
        t=template(); self.assertEqual(len(t['rows']),64); self.assertEqual(len({(r['evaluator_id'],r['case_id']) for r in t['rows']}),64)
        for case in range(1,9): self.assertEqual(sum(r['order']==1 and r['case_id']==f'P{case:02}' for r in t['rows']),1)
    def test_duplicate(self):
        t=template(); t['rows'][1]=copy.deepcopy(t['rows'][0]); self.assertRaises(ValueError,report,t)
    def test_fake_uncollected(self):
        t=template(); t['rows'][0]['completed']=1; self.assertRaises(ValueError,report,t)
    def test_synthetic_counts(self):
        t=template(); t['data_kind']='synthetic_test'
        for r in t['rows']:
            c=int(r['case_id'][1:]); r.update(completed=1,active_minutes=10,elements={e:1 for e in ELEMENTS},critical_flag=0,target_class='activity' if c%2 else 'experience',named_feasibility='feasible' if c%2 else 'undetermined',next_action='safe_test' if c%2 else 'investigation',key_distinction='present' if c%2 else 'absent',concept_ids=['H1'])
        result=report(t); self.assertEqual(result['status'],'synthetic_only'); self.assertEqual(result['semantic_elements']['present'],320); self.assertEqual(result['simple_timely_complete']['count'],16); self.assertTrue(all(result['candidate_numeric_checks'].values())); self.assertEqual(result['concept_set_agreement']['mean_jaccard'],1)
        t['rows'][0]['critical_flag']=1;t['rows'][0]['critical_reason']='synthetic error';t['rows'][0]['elements']['D']=0
        result=report(t); self.assertEqual(result['critical']['flagged'],1);self.assertEqual(result['semantic_elements']['present'],319);self.assertFalse(result['candidate_numeric_checks']['no_observed_critical_and_no_unscored'])
    def test_no_variation(self):
        t=template(); t['data_kind']='synthetic_test'
        for r in t['rows']: r['target_class']='activity'
        result=report(t); self.assertEqual(result['fixed_item_agreement']['target_class']['raw_agreement'],1);self.assertFalse(result['fixed_item_agreement']['target_class']['informative_variation'])
    def test_collected_ref_required(self):
        t=template(); t['data_kind']='collected';t['rows'][0]['completed']=1;self.assertRaises(ValueError,report,t)

if __name__=='__main__': unittest.main(verbosity=2)
