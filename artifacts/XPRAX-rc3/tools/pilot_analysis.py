"""Descriptive pilot reporting from reconciled facilitator codes, not narrative scoring."""
import argparse
import itertools
import json
import random
import statistics
from pathlib import Path

CASES=[f'P{i:02}' for i in range(1,9)]
EVALUATORS=[f'E{i:02}' for i in range(1,9)]
CORE=set('H1 H2 H3 H4 H5 I1 I2 I3 A1 A2 A3 S1 S2 S3 S4 S5 S6 N1 N2 N3'.split())
ELEMENTS=('C','P','D','DE','V')
FIXED={
 'target_class':{'activity','experience','collective','system_capability','mixed','other','unknown'},
 'named_feasibility':{'feasible','infeasible','undetermined','not_applicable','unclear'},
 'next_action':{'investigation','safe_test','containment','deployment','pause','other','unclear'},
 'key_distinction':{'present','absent','unclear'},
}


def template(seed=20261207):
    order=list(range(8)); random.Random(seed).shuffle(order)
    rows=[]
    for evaluator,start in zip(EVALUATORS,order):
        for n,case in enumerate(CASES[start:]+CASES[:start],1):
            rows.append({'evaluator_id':evaluator,'case_id':case,'order':n,'active_minutes':None,
                         'completed':None,'elements':{e:None for e in ELEMENTS},'critical_flag':None,
                         'critical_reason':None,'target_class':None,'named_feasibility':None,
                         'next_action':None,'key_distinction':None,'concept_ids':None,
                         'raw_record_ref':None,'adjudication_ref':None})
    return {'baseline_version':'0.1.0-rc3','data_kind':'uncollected','assignment_seed':seed,'rows':rows}


def ratio(n,d):
    return round(n/d,6) if d else None


def report(data):
    kind=data['data_kind']
    if kind not in {'uncollected','synthetic_test','collected'}:
        raise ValueError('Invalid data_kind')
    if not isinstance(data.get('baseline_version'),str) or not data['baseline_version']:
        raise ValueError('Missing baseline version')
    rows=data['rows']; keys=[(r['evaluator_id'],r['case_id']) for r in rows]
    expected=set(itertools.product(EVALUATORS,CASES))
    if len(keys)!=64 or set(keys)!=expected:
        raise ValueError('Exactly one row for each of 64 assigned evaluator-case pairs is required.')
    for evaluator in EVALUATORS:
        if sorted(r['order'] for r in rows if r['evaluator_id']==evaluator)!=list(range(1,9)):
            raise ValueError('Invalid case ordering')
    for r in rows:
        if set(r['elements'])!=set(ELEMENTS): raise ValueError('Wrong semantic elements')
        for v in [*r['elements'].values(),r['completed'],r['critical_flag']]:
            if v is not None and (type(v) is not int or v not in (0,1)):
                raise ValueError('Binary codes must be integer 0/1 or null')
        t=r['active_minutes']
        if t is not None and (type(t) not in (int,float) or not 0<=t<1e6):
            raise ValueError('Invalid active minutes')
        for k,allowed in FIXED.items():
            if r[k] is not None and r[k] not in allowed: raise ValueError(f'Invalid {k}')
        ids=r['concept_ids']
        if ids is not None and (not isinstance(ids,list) or len(set(ids))!=len(ids) or not set(ids)<=CORE):
            raise ValueError('Invalid core concept set')
        if r['critical_flag']==1 and not r['critical_reason']: raise ValueError('Critical reason required')
        if kind=='collected' and r['completed'] is not None and not r['raw_record_ref']:
            raise ValueError('Collected row requires raw record reference, including incomplete assignment')
    present=sum(r['completed'] is not None for r in rows)
    if kind=='uncollected' and any(r['completed'] is not None or r['critical_flag'] is not None or r['active_minutes'] is not None or any(v is not None for v in r['elements'].values()) or any(r[k] is not None for k in FIXED) or r['concept_ids'] is not None for r in rows):
        raise ValueError('Uncollected template must not contain scores or observations')
    semantic={e:{'present':sum(r['elements'][e]==1 for r in rows),'missing_or_failed':sum(r['elements'][e]!=1 for r in rows),'unscored':sum(r['elements'][e] is None for r in rows)} for e in ELEMENTS}
    total=sum(x['present'] for x in semantic.values())
    crit=sum(r['critical_flag']==1 for r in rows); crit_unknown=sum(r['critical_flag'] is None for r in rows)
    simple=[r for r in rows if r['case_id'] in ('P01','P02')]
    timely=sum(r['completed']==1 and r['active_minutes'] is not None and r['active_minutes']<=15 and r['critical_flag']==0 and all(r['elements'][e]==1 for e in ELEMENTS) for r in simple)
    # Fixed-family pair counts only within same case. Null means missing, not a category.
    agreement={}
    for item in FIXED:
        eq=den=0; detail={}; observed=set()
        for case in CASES:
            vals=[r[item] for r in rows if r['case_id']==case and r[item] is not None]
            observed.update(vals)
            pairs=list(itertools.combinations(vals,2)); n=sum(a==b for a,b in pairs)
            eq+=n; den+=len(pairs)
            detail[case]={'agreement':ratio(n,len(pairs)),'comparable_pairs':len(pairs),'coded_records':len(vals)}
        agreement[item]={'equal_pairs':eq,'comparable_pairs':den,'possible_pairs':8*28,'raw_agreement':ratio(eq,den),'observed_categories':sorted(observed),'case_breakdown':detail,'informative_variation':len(observed)>1}
    jac=[]; empty=0
    for case in CASES:
        sets=[set(r['concept_ids']) for r in rows if r['case_id']==case and r['concept_ids'] is not None]
        for a,b in itertools.combinations(sets,2):
            if a or b: jac.append(len(a&b)/len(a|b))
            else: empty+=1
    by_concept={}
    for concept in sorted(CORE):
        pp=nn=discordant=0
        for case in CASES:
            vals=[concept in r['concept_ids'] for r in rows if r['case_id']==case and r['concept_ids'] is not None]
            for a,b in itertools.combinations(vals,2):
                if a and b: pp+=1
                elif not a and not b: nn+=1
                else: discordant+=1
        by_concept[concept]={'positive_agreement':ratio(2*pp,2*pp+discordant),'negative_agreement':ratio(2*nn,2*nn+discordant),'both_positive':pp,'both_negative':nn,'discordant':discordant}
    times={}
    for case in CASES:
        vals=[r['active_minutes'] for r in rows if r['case_id']==case and r['active_minutes'] is not None]
        times[case]={'n':len(vals),'median':statistics.median(vals) if vals else None,'range':[min(vals),max(vals)] if vals else None}
    checks={'semantic_completion': total/320>=.90, 'simple_time':timely/16>=.80,
            'no_observed_critical_and_no_unscored':crit==0 and crit_unknown==0,
            'fixed_raw_agreement':all(x['comparable_pairs']==224 and x['informative_variation'] and x['raw_agreement']>=.80 for x in agreement.values())}
    complete=present==64 and all(all(v is not None for v in r['elements'].values()) and r['critical_flag'] is not None for r in rows)
    state='not_run' if kind=='uncollected' else 'synthetic_only' if kind=='synthetic_test' else 'incomplete_data' if not complete else 'manual_review_required'
    return {'data_kind':kind,'baseline_version':data['baseline_version'],'status':state,'assigned_records':64,'records_with_completion_code':present,
            'semantic_elements':{'by_element':semantic,'present':total,'assigned':320,'rate':ratio(total,320) if present else None},
            'critical':{'flagged':crit,'unscored':crit_unknown,'reasons':[{'evaluator':r['evaluator_id'],'case':r['case_id'],'reason':r['critical_reason']} for r in rows if r['critical_flag']==1]},
            'simple_timely_complete':{'count':timely,'assigned':16,'rate':ratio(timely,16) if present else None},
            'fixed_item_agreement':agreement,'concept_set_agreement':{'mean_jaccard':statistics.mean(jac) if jac else None,'nonempty_union_pairs':len(jac),'empty_empty_pairs':empty,'by_concept':by_concept},
            'active_minutes_by_case':times,'candidate_numeric_checks':checks if kind!='uncollected' else None,
            'limitations':'Raw descriptive statistics only; 64 clustered records are not independent people. No alpha, uncertainty intervals, qualitative adjudication or construct validity automated. Missing and low-variation data require review. No automatic Gate 02/03 pass; collected label is supplied by facilitator, not verified by this program.'}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest='cmd',required=True)
    t=sub.add_parser('template'); t.add_argument('output',type=Path); t.add_argument('--seed',type=int,default=20261207)
    r=sub.add_parser('report'); r.add_argument('input',type=Path); r.add_argument('--output',type=Path)
    args=parser.parse_args()
    if args.cmd=='template':
        args.output.write_text(json.dumps(template(args.seed),indent=2)+'\n')
    else:
        text=json.dumps(report(json.loads(args.input.read_text())),indent=2)+'\n'
        if args.output: args.output.write_text(text)
        else: print(text,end='')

if __name__=='__main__': main()
