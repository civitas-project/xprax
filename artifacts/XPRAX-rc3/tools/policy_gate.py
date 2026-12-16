"""Structural consistency check only; never establishes actual safety/authorization."""
import argparse
import json
from pathlib import Path


def check(action):
    problems = []
    allowed = {'pass', 'fail', 'unknown', 'not_applicable'}
    checks = action.get('constraints', [])
    if not isinstance(checks, list):
        raise ValueError('constraints must be an array')
    states = []
    for c in checks:
        state = c.get('status')
        if state not in allowed or not c.get('id') or not c.get('basis'):
            problems.append('Each constraint needs id, valid status and basis.')
            state = 'unknown'
        states.append(state)
    if len({c.get('id') for c in checks}) != len(checks):
        problems.append('Duplicate constraint ID.')
    for k in ('resource_feasibility', 'binding_compensation'):
        value = action.get(k, 'unknown')
        if value not in allowed:
            problems.append(f'Invalid {k}.')
            value = 'unknown'
        if not action.get(k + '_basis'):
            problems.append(f'Missing basis: {k}.')
            value = 'unknown' if value != 'fail' else value
        states.append(value)
    if 'fail' in states:
        expected = 'infeasible'
    elif action.get('screening_complete') is not True or 'unknown' in states:
        expected = 'undetermined'
    else:
        expected = 'feasible'
    if action.get('feasibility') != expected:
        problems.append(f'Feasibility must be {expected} on declared inputs.')
    if not action.get('action_id') or not action.get('action'):
        problems.append('Name the specific action.')
    rec = action.get('recommendation')
    readiness = action.get('readiness')
    route = action.get('authorization_route')
    auth = action.get('authorization_status')
    execution = action.get('execution_state')
    if rec not in {'direct','conditional','none'}:
        problems.append('Invalid recommendation.')
    if readiness not in {'sufficient_for_named_action','insufficient','not_assessed'}:
        problems.append('Invalid readiness.')
    if route not in {'existing_policy','human_resolution_required'}:
        problems.append('Invalid authorization route.')
    if auth not in {'granted','denied','pending','not_required'} or not action.get('authorization_basis'):
        problems.append('Authorization status and basis required.')
    if route == 'human_resolution_required' and auth == 'not_required':
        problems.append('Required human resolution cannot be marked not_required.')
    if execution not in {'not_started','approved_for_execution','executed','paused','rejected','aborted'}:
        problems.append('Invalid execution state.')
    if rec == 'direct' and (expected != 'feasible' or readiness != 'sufficient_for_named_action'):
        problems.append('Direct recommendation requires feasible and sufficient named-action readiness.')
    if rec == 'conditional' and not action.get('conditions'):
        problems.append('Conditional recommendation needs explicit conditions.')
    if execution in {'approved_for_execution','executed'}:
        if expected != 'feasible' or readiness != 'sufficient_for_named_action' or auth not in {'granted','not_required'}:
            problems.append('Execution approval blocked by feasibility, readiness or authorization.')
        if rec != 'direct':
            problems.append('Resolve conditions and record an admissible direct action before execution.')
        if type(action.get('requires_prospective_criteria')) is not bool:
            problems.append('Declare whether prospective criteria are required.')
        if action.get('requires_prospective_criteria') and not action.get('criteria_refs'):
            problems.append('Required prospective criteria are missing.')
    return {'expected_feasibility':expected,'structurally_consistent':not problems,'issues':problems,
            'limitation':'Checks declared record consistency only; no factual or deployment authorization.'}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('record',type=Path)
    args=parser.parse_args()
    result=check(json.loads(args.record.read_text()))
    print(json.dumps(result,indent=2))
    return 0 if result['structurally_consistent'] else 2

if __name__=='__main__':
    raise SystemExit(main())
