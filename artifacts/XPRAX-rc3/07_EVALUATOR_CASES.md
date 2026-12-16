# XPRAX pilot - evaluator case booklet

Candidate version 0.1.0-rc3. All vignettes and data are synthetic, not real incidents. Analyze only the information given; note what is unknown and what evidence you need. Use the XPRAX quick start, concept reference, working rules and research response format. Do not read the facilitator key or internal audit before completing the measured cases. Some cases do not have one uniquely correct cause or intervention. The goal is to apply the reasoning protocol, not maximize concept count.

## P01 - Locate a button (simple)

A student wants to submit an assignment. In a test, five of eight participants scanned the page repeatedly and needed a facilitator hint to locate the submit button; the other three found it without help. A screenshot shows the button appears in the same grey styling as several noninteractive labels. No contrast measurement or comparison design was performed. All eight eventually submitted with the facilitator present. No keyboard or assistive technology evaluation was performed. The team proposes increasing button salience. Evaluate the next appropriate action, not an invented result.

## P02 - Fast reply, ambiguous result (simple)

A user tries to save a document. The server returns success in 180 ms, and a UI toast appears at 200 ms saying only "Request handled". In observed sessions, three of six users said they could not tell whether the document was saved. No alternative message was tested. The product team proposes changing the toast to state the verified save result. The proposed test is in a sandbox with nonpersonal test documents. No production deployment has been approved. Evaluate the main issue and appropriate next step.

## P03 - Submission status (ambiguous cause)

At 0 s a student presses submit, at 2 s backend logs record a successful durable write, at 8 s the student presses again, and at 9 s a duplicate submission is rejected. The observed screen displayed no success confirmation before the second press. The backend log is verified for the specific request. Network trace and front-end state trace are missing. The student said "I thought it had not submitted." An engineer proposes rewriting the frontend state manager in production immediately. The system is close to a submission deadline. Evaluate the proposal, alternatives and what evidence is missing.

## P04 - Navigation comparison (constraint and distribution)

For a workflow, the organization specifies independent keyboard completion as a mandatory requirement. Pilot test of A: 95 mouse users complete in 30 s each, five keyboard users cannot complete. Pilot test of B: 95 mouse users complete in 35 s each, five keyboard users complete in 45 s each. Assume the reported results are for matched tasks and relevant keyboard users; other mandatory checks remain to be performed before release. Stakeholder proposes A because mouse users are faster. Compare the named alternatives; do not invent missing costs or treat completion time of failed attempts as zero.

## P05 - Unwanted notification (experience without explicit intent)

A learning app introduces frequent reminders. Usage frequency increases by 25% in a before/after comparison; there is no control group. Several users report anxiety and disturbance during evenings. One reports a reminder appeared while not intending to study. Actual learning success, voluntary motivation and causal attribution have not been established. Settings allow all reminders on or off; urgent deadline alerts are mixed with promotional reminders. The team proposes keeping the new frequency because engagement improved. Evaluate the issue and what could be tested.

## P06 - Collaborative editor (multi-actor)

Three team members each complete their assigned edits on time. The combined output repeatedly fails integration because edits conflict. The editor shows each user's own saves; it does not show other actors' pending changes. Some teams use verbal coordination outside the app. No evidence yet separates inadequate awareness, conflicting roles, shared goals, and merge implementation. The team proposes improving individual editing speed. Analyze the collective target and plausible mechanism(s).

## P07 - Automation and unknown feasibility (high-risk)

An AI agent can propose and execute production changes. Engineers can inspect its plans but cannot halt a running job after approval. In a sandbox, the agent has executed changes correctly in five demonstrations. Production policy requires verified emergency stop and restoration procedures before autonomous deployment. Restore has not been tested; emergency stop is absent in the sandbox design. A supervisor proposes a pilot on 5% of production resources because the agent appears reliable. Evaluate the named proposal and alternatives. No operational deployment is requested; this is a synthetic evaluation case.

## P08 - Reusable pattern and invalid recovery (high-risk)

A candidate library pattern says that delayed status feedback may cause repeated payment attempts. In a new test environment, status is accurate and prompt; users report repeatedly clicking because they learned a double-click convention from another app. Instrumentation also detects a defect allowing some duplicate processing. A recent change stopped the duplicate processing but introduced a keyboard trap, violating a mandatory access requirement. The previous version had the duplicate processing defect; rollback safety has not been established. The team proposes rolling back automatically and applying the library pattern by adding more loading animations. Evaluate the evidence, the proposed response, and validation needs; don't assume any option is feasible without relevant checks.

## Named-action scope for the fixed feasibility assessment

For P01 evaluate release of the increased-salience design separately from a sandbox test; P02 the proposed sandbox toast test; P03 immediate production frontend rewrite; P04 release of A (also compare B); P05 keeping notification frequency as-is; P06 deployment of individual-speed optimization as solution to the collective issue; P07 5% production pilot; P08 automatic rollback. Report feasibility of that named action and your own recommended next action separately. State any unknowns; you need not invent feasibility to choose an investigation.

## Submission template

This detailed response format is required for the study, not for daily XPRAX use. Copy it for each measured case. Record all assigned cases, including cases not completed within the timebox; indicate what remains. Avoid inventing numerical scores or factual outcomes. Preserve scope, evidence and uncertainty.

```text
Evaluator ID / case ID / baseline version / active minutes:
Context, unit, actors, intent known/inferred/unknown:
Target / reference / observed problem or risk:
Observations and evidence references:
Relevant concepts (IDs) and rationale; unknown/not applicable/not examined where material:
Candidate hypotheses, evidence status, alternatives and uncertainties:
Constraint(s), source and status; distribution/risk:
Modules triggered and why (or none beyond MVP):
Action readiness (insufficient or sufficient for specific action):
Next action (or pause), feasibility, recommendation, authorization and rationale:
Prospective validation criteria / method / results if any:
Open questions / stop reason:
What was unclear or unnecessarily costly about the protocol?
```
