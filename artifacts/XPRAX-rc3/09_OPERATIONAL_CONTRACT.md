# XPRAX: aturan kerja dan referensi teknis

Version 0.1.0-rc3. Start with 13_QUICK_START.md; use this file when a decision needs more detail. This is the source of the full working rules. The 20 core definitions and historical IDDE choices are unchanged. The rules are candidate conventions, not proof of reliable use. Do not carry study results silently across versions.

## 1. Core placement and extension admission

20 core concepts are the frozen *working vocabulary*, not a claim of an irreducible universal ontology. For a proposed core change, document (1) a scoped contrast against nearby concepts, (2) what diagnostic distinction or action would be lost under the strongest plausible composite alternative, (3) why the distinction must be available across materially different interaction classes, and (4) the cost of retaining it versus a local variable or reusable extension. A module can be broadly useful without having to be core. Prefer the representation that preserves distinctions with the least compulsory complexity. If alternatives tie or evidence is missing, retain the current baseline and register the objection. Core changes need versioned review and affected-domain reaudit; a reviewer does not have to accept the baseline.

Error Tolerance is kept explicit in Error Robustness, not merged into S4 or S6. Counterexample: a typo already made is accepted and yields usable results, while a second system with identical typo prevention and retry capability returns no result. Tolerance therefore cannot be assumed to reduce to prevention or recovery. The existing S6/Tolerance placement is a provisional modeling choice, not a proven asymmetry in cross-context necessity. Comparative ablation (same cases with Tolerance as core, as explicit extension, or as hidden composite) should compare omitted distinctions, chosen action, record effort and evaluator consistency. RC3 retains the existing placement because the explicit extension can already express the distinction. Similar treatment applies to Actual Trust, Satisfaction and Coordination. A finding that an extension is routinely missed by screening is evidence for revisiting its placement.

## 2. Extension variable dictionary

The five modules below are registered candidate modules, not five new core domains. They use stable IDs for pilot coding; new local variables require the same identity, scope, evidence and nonduplication fields. Each module declares activation (`active`, `not_applicable`, `not_examined`, `unknown` with reason), unit, variable/claim records, references to core/context and evidence, unknowns, and decision relevance. An active module can have unknown variables. No module requires scalar aggregation.

| ID / type | Unit and definition | Contrast / candidate evidence |
|---|---|---|
| EX-E1 Aesthetic appraisal / evaluative judgment | Actor, artifact, episode; appraisal of sensory/formal qualities relative to preferences/context. | Detecting a layout is not liking its form; direct appraisal and explanation under specified conditions. |
| EX-E2 Satisfaction / evaluative judgment | Actor, activity/episode, reference expectations or needs, period; assessment that an experience or result meets them. | Same frustration, different satisfaction with result; elicited evaluation and reference. |
| EX-E3 Experiential quality / local typed variable | Actor and episode; name, define specific quality not otherwise represented, e.g. perceived immersion. | Do not duplicate Affect or Motivation; declare what a direct measure would be and what it cannot establish. |
| EX-S1 Awareness / relational knowledge | Actor A about actor B or collective activity at time t; what A knows about B's relevant state/action. | Individual status feedback need not communicate others' actions; prediction/elicitation and actual state comparison. |
| EX-S2 Coordination / multi-actor mechanism | Actors, roles, temporal/dependency relation; alignment of actions needed for a shared outcome. | Communication may occur without coordinated actions; event traces, dependency and conflict outcomes. |
| EX-S3 Communication / multi-actor mechanism | Sender, recipient, message, channel and time; exchange of relevant information among actors. | A message sent need not yield shared understanding; message trace, reception and interpretation kept separate. |
| EX-S4 Shared understanding / collective relational condition | Named actors, proposition/task/state and time; alignment of interpretations relevant to joint work. | Agreement in words need not imply aligned mental models; independent elicitation, discrepancies and referent checks. |
| EX-S5 Collective outcome / scoped A1 or A2 instance | Group, shared target and period; collective effectiveness/efficiency or novelty/relevance. | Not an extra core concept or sum of individual outputs; integration results and resources. |
| EX-T1 Actual trust / human relational state | Actor, system, specific task, period; trust actually held toward system under uncertainty. | Reliance under compulsion is not necessarily trust; report and reason, behavior as separate evidence. |
| EX-T2 Trustworthiness / relational system assessment | System/version, task, constraints, period; evidence-based suitability to be relied upon for that use. | Accuracy alone or confident presentation insufficient; task-specific tests, known limits and evidence coverage. |
| EX-T3 Reliance / observed behavior | Actor, delegation/use decision, alternatives and time; behavior of relying on system. | Record whether choice was voluntary and alternatives existed; not direct trust measurement. |
| EX-R1 Prevention / reference to S6 | Defined error event, system boundary, baseline and conditions. | Event does not occur; measure occurrence, not just downstream harm. No second S6 score. |
| EX-R2 Tolerance / system capability | Defined error event occurs; system preserves acceptable activity/result under specified conditions. | Distinct from preventing that event and restoring after unacceptable degradation; fault scenario and continuity test. |
| EX-R3 Recovery / reference to S4 | Disruption, prior/usable state, target and conditions. | Verify restored state or regained goal, including losses. No second S4 score. |
| EX-G1 Obligation / normative constraint | Source, accountable authority, affected party, scope and applicability. | Requirement is not an empirical claim; record source and status, refer to qualified review when needed. |
| EX-G2 Harm/benefit / consequence | Affected party/group, action, outcome and time horizon. | Nonuser harm can exist despite high user satisfaction; document severity, distribution, uncertainty. |
| EX-G3 Autonomy/privacy/fairness/safety / normative assessment | Defined concern, evidence and applicable criterion, with rights and authority separate. | Do not assume system controls equal autonomy, or a transparent practice equals acceptable privacy. No general ethical/legal certification. |

When to use each module (activation guidance):

| Extension | Unit / variabel kandidat | Kapan aktif | Relasi core dan batas |
|---|---|---|---|
| Experiential Evaluation | Episode/pengalaman; aesthetic appraisal (penilaian estetis), satisfaction (evaluasi pemenuhan kebutuhan/ekspektasi), experiential quality lain yang didefinisikan lokal. | Pengalaman estetis/hedonis/evaluatif merupakan target atau mediator material. | Perception, Cognition, Affect, Motivation. Kepuasan tidak sama dengan emosi positif; selera berbeda antarkonteks. Gunakan laporan, alasan, referensi; jangan inferensi dari klik saja. |
| Social Interaction | Aktivitas multiaktor; actor IDs, peran, tujuan bersama/individual, dependensi; awareness (pengetahuan keadaan/tindakan orang lain), coordination (penyelarasan aksi), communication (pertukaran informasi), shared understanding (keselarasan pemahaman). | Hasil satu aktor bergantung pada yang lain atau dampak sosial material. | Relasi antaraktor; feedback sistem dibedakan dari komunikasi manusia. Ukur hasil kolektif dan distribusi dampak terpisah; jangan mengasumsikan konsensus. Istilah internal masih kandidat audit. |
| Trust-state | Aktor, sistem, tugas, periode; actual trust (kepercayaan aktual), trustworthiness (kelayakan berdasarkan bukti), reliance (perilaku mengandalkan, indikator terpisah). | Risiko overtrust/undertrust atau keputusan delegasi material. | N3, S3, S1, S5; tidak menganggap confidence tampilan, reliance, atau akurasi saja sebagai trust. Tidak ada rumus kalibrasi universal. |
| Error Robustness | Target event, batas sistem, state dan tujuan; prevention=S6, recovery=S4, tolerance (keberlangsungan/hasil yang tetap dapat diterima walau error yang ditentukan terjadi). | Error, fault, atau mitigasi menjadi target material. | Tolerance tidak diduplikasi sebagai S4/S6. Ukur event dan konsekuensi terpisah; mekanisme yang sama boleh berperan ganda jika target berbeda. |
| Normative Governance | Pihak terdampak; kewajiban, sumber otoritas, risiko, hak/kepentingan; privacy, safety, fairness, autonomy, kewajiban lain. | Screening wajib pada semua kasus; perluasan ketika risiko/kewajiban/dampak pihak lain material. | Menghasilkan constraint dan pertimbangan nilai, tidak mengubah identitas core. Tidak menggantikan hukum, standar, penilaian ahli. Catat konflik kewajiban, otoritas dan dasar penerapannya. |

For social cases use actor-specific IDs and distinguish shared goal from assumed consensus. For Error Robustness record separate event, consequence and post-event restoration. For Trust-state do not combine EX-T1 and EX-T2 into a numerical calibration measure without a validated common interpretation. Governance screening remains required even when no extended module is active.

## 3. Action-specific decision gates

Evaluate each *named action*, not the entire case with one Boolean. A sandbox inspection, temporary containment and production rollout are separate alternatives. Scope of evidence and authorization must match the action. Readiness means enough evidence for that action, not a final causal explanation.

| Gate | Values / policy |
|---|---|
| Applicable mandatory constraints | `pass`, `fail`, `unknown`, `not_applicable` with reason. Known fail takes precedence over unknown; otherwise unknown blocks a positive feasibility assertion. An empty list is not evidence of absence: require completed applicability screening. |
| Compensation | `within_bounds` (machine field `pass`), `outside_bounds` (machine field `fail`), `unknown`, `not_applicable`. Binding compensation boundaries are feasibility constraints; negotiable losses remain explicit objectives/preferences, not hidden mandatory requirements. Changes to binding boundaries require legitimate policy authority and cannot waive applicable obligations. |
| Feasibility | `feasible` only when screening complete and material mandatory/binding conditions pass; `infeasible` on known violation; `undetermined` otherwise. Resource/technical feasibility also applies. |
| Recommendation | `direct`, `conditional`, `none`. A conditional statement names unmet conditions and does not authorize action. May recommend a separately feasible investigation while rollout remains undetermined. |
| Authorization route | `existing_policy`, `human_resolution_required`. Record actual authorization status separately: `granted`, `denied`, `pending`, `not_required` with rationale. Existing policy is not proof it was satisfied. |
| Readiness | `sufficient_for_named_action`, `insufficient`, `not_assessed`. State the relevant claim evidence and unresolved alternatives. |
| Execution state | `not_started`, `approved_for_execution`, `executed`, `paused`, `rejected`, `aborted`. Approval requires positive feasibility, readiness and applicable authorization, plus prospective criteria if action changes system or is a measured test. No rule here bypasses external execution controls. |
| Validation | `not_started`, `pending`, `passed`, `failed`, `undetermined` per criterion and version. No test implies pending, not pass. |

Evidence status is per claim, scope and time. Observations, inferred causes, assumptions and norms are different record kinds. `conflicting` is not merely a midpoint on an ordinal confidence scale; preserve opposing evidence. `refuted` requires a stated claim and evidence incompatible within its scope; a failed prediction can also reveal invalid measurement or conditions. A new hypothesis version never erases a prior one.

## 4. Langkah kerja harian

Gunakan satu catatan. Proses boleh kembali ke langkah sebelumnya; tahap belum selesai diberi status yang tepat, bukan hasil buatan.

| Langkah | Tindakan dan keluaran |
|---|---|
| Context / Konteks | Siapa yang mengalami masalah? Apa tugas, situasi, atau pengalaman yang terkait? Catat tujuan jika diketahui dan batas yang berlaku. |
| Problem / Masalah | Apa yang terjadi, apa yang diharapkan, dan apa buktinya? Pisahkan fakta dari dugaan. |
| Diagnosis / Penyebab | Pilih konsep yang relevan, rumuskan kemungkinan penyebab, dan cari bukti pembeda. Catat hal yang belum diketahui. |
| Decision / Perbaikan | Bandingkan tindakan yang mungkin. Periksa kewajiban, risiko, kelayakan, kesiapan bukti dan izin untuk tindakan itu. |
| Validation / Pengujian | Tentukan kriteria sebelum pengujian atau perubahan. Periksa hasil, regresi, dan apakah perlu memperbaiki diagnosis. |

Periksa kewajiban, pihak terdampak, status bukti, alasan tindakan dan hal yang belum diketahui. 13_QUICK_START.md memuat formulir ringkas. Catatan 13 baris dalam instrumen penelitian bukan kewajiban penggunaan harian.

## 5. Membandingkan alternatif

1. Rumuskan konflik potensial/teramati/residual dan kandidat mitigasi. Kelayakan dinilai sebelum optimasi.
2. Identifikasi kewajiban wajib (kewajiban/risk boundary yang sah), tujuan atau preferensi yang dapat dinegosiasikan, dan batas kompensasi. Tetapkan kondisi pembanding dan jangka waktu; jangan reset baseline diam-diam antariterasi.
3. Per alternatif: kelayakan = feasible/infeasible/undetermined, disertai bukti. Alternatif tidak layak tidak dipilih karena skor tinggi. Kelayakan yang belum diketahui tidak dianggap lolos. Tidak ada alternatif layak dalam ruang pencarian bukan bukti tidak ada solusi yang mungkin.
4. Prioritas berasal dari konteks dan penilaian nilai yang dapat dijustifikasi; konflik nilai material tanpa kebijakan diselesaikan otoritas yang sah, bukan oleh formula. Otoritas tidak dapat mengabaikan kewajiban wajib.
5. Bandingkan dampak, distribusi kelompok/pihak terdampak, waktu, risiko, reversibilitas, biaya, ketidakpastian. Mitigasi atau perluas alternatif apabila informasi/manfaat tambahan material. Pertimbangkan status quo jika feasible, dan alternatif penanganan sementara.
6. Skor gabungan untuk tujuan tertentu boleh hanya jika kriteria, satuan/transformasi, bobot, arah nilai, batas kompensasi, dependensi, dan sensitivitas dijelaskan; pertahankan data material dan distribusi. Jangan menganggap bobot diturunkan objektif dari konteks. Tidak ada universal UX score.
7. Tiga dimensi keluaran terpisah: feasibility; recommendation = direct/conditional/none; jalur izin = existing_policy / human_resolution_required; status izin dicatat terpisah sesuai tabel pemeriksaan tindakan. Rekomendasi menyebut tindakan spesifik (mis. uji prototype, bukan rilis). Eksperimen/penanganan sementara sendiri harus layak.

## 6. Kapan memperdalam dan menghentikan analisis

1. Start with context and problem, screen relevant concepts, constraints and affected groups. Record known/inferred/unknown intent, not a forced goal.
2. Ask whether a missing fact could plausibly change the target, admissibility, recommended action, binding constraint, affected group outcome, or acceptance of residual risk. If yes, name the question and corresponding module; if no, record why omission is proportionate. Safety-critical uncertainty may justify containment before explanation; containment is independently gated.
3. For candidate hypotheses, ask what observation would discriminate the live alternatives, including coexistence, measurement error and external factors. Do not simply gather confirmatory evidence. Use a qualitative comparison if quantitative scales are unjustified.
4. Stop investigation when ready for a named action AND no unresolved material issue blocks that action; if further information cannot be acquired, pause with reason, owner/condition for reopening and unresolved risk. A pause is not epistemic resolution. If no safe action is found, record that limited search result.
5. Before system intervention or measured experiment, freeze target, reference, method, population, guardrails, regression criteria, horizon and handling of failure. If criteria change, preserve comparison with earlier criteria, reason, version, and need for retest.
6. Validate both target and related/regression conditions. New evidence can reopen a finding, diagnosis, pattern, intervention or extension; distinguish actual change of state from invalid prior inference. Retain prior version and references.

| Trigger | Analisis tambahan |
|---|---|
| Kebutuhan wajib berisiko atau status belum diketahui | Periksa aturan dan bukti; jangan rilis jika kelayakan belum diketahui. Pertimbangkan penanganan sementara yang sendiri layak. |
| Alternatif penyebab mengubah tindakan | Periksa penyebab alternatif, cari bukti pembeda, telusuri sebab dan dampak. |
| Dependensi/interaksi atau efek transitif material | Analisis sebab dan dampak, urutan serta kombinasi perubahan. |
| Konflik tujuan/kompensasi/kelayakan | Bandingkan alternatif dan mitigasi; cek sensitivitas jika dapat dihitung. |
| Dampak tidak merata | Analisis kelompok pengguna; laporkan kelompok, tingkat dampak dan ketidakpastian. |
| Pengalaman, trust, error atau interaksi sosial material | Extension sesuai kontrak, bukan seluruh extension sekaligus. |
| Hasil berisiko, sulit dibatalkan, atau sangat tidak pasti | Periksa kecukupan bukti, rencana rilis dan pengujian sesuai risiko, otorisasi, rencana pemulihan jika layak. |

Pisahkan dampak masalah dari nilai informasi tambahan. Tentukan kedalaman akar penyebab sesuai tindakan yang dapat diambil. Pilih penerapan langsung, uji terbatas atau bertahap menurut risiko; ukuran kecil dan reversibilitas tidak otomatis aman. Kegagalan mungkin berasal dari diagnosis, keputusan, implementasi, pengukuran atau faktor eksternal. Pilih pemulihan, koreksi, penanganan sementara atau diagnosis ulang sesuai kelayakan; versi lama tidak otomatis aman.

## 7. Catatan, pola penyebab dan perubahan versi

Standard record: record ID/version, specification version, context, problem, evidence with source and scope, findings, hypotheses with claim-level status, readiness, decision(s), validation criteria/results, modules and history. Unknown/N/A/not-examined/pending are distinct, not zero. Each material claim references evidence or explicitly marked assumption; each action references diagnosis and constraints; validation references actual action/version and prior criteria. A one-page record suffices for simple cases. Separate files are unnecessary.

Reusable patterns have stable ID and immutable version, factor and relationship definitions, context, conditions, mechanism, evidence for and against, status, exceptions and supersession. Proposed pattern may be reused only as a candidate hypothesis; supported pattern still requires local fit/evidence. Counterevidence opens review rather than automatically retiring a general pattern. Retire or narrow a pattern if warranted; historical decisions remain traceable to old versions. Extension states: local, candidate reusable, reviewed reusable, retired. No transition to core without reviewing definitions, distinctions and cross-context need. Technical and documentation changes must be versioned; new scientific evidence and major core-concept changes require recorded review.

Baseline releases have versions. A core change requires a reason, Domain 01-02 review, affected Domain 03-09 review, explicit acceptance, migration/compatibility notes and independent review as applicable. Reproduce evaluations using the recorded baseline and pattern versions.

### Record fields and optional modules

`unknown`, `not_applicable` (with reason), `not_examined`, and `pending` are different. Optional fields do not remove required information when it could change a decision. Evidence may be referenced from several claims.

Modules: `causal_trace` (edges/conditions/evidence); `context_extension`; `tradeoff` (alternatives/constraints/reference/impact); `population`; `risk_governance`; `experiential`; `social`; `trust_state`; `error_robustness`; `validation`; `pattern_reference`. Logical traceability links diagnosis -> decision -> implementation -> validation without mandatory separate documents.

### Worked record (synthetic example, not a completed test)

The dashboard example is a proposed prototype test, not an approved release. These fields are illustrative, not a final data schema. The action object is available in `pilot_templates/example_pending_action.json`; the checker tests declared consistency, not actual facts.

```yaml
record_id: DX-DASH-01
baseline_version: 0.1.0-rc3
record_version: 1
context: { unit: incident_monitoring, actors: [engineer], intent: known }
problem: { target: incident_status, kind: observed_in_scenario, observations: [O1] }
evidence: [{ id: O1, source: synthetic_scenario, scope: dashboard, limitations: [no_real_observations] }]
findings: [{ id: F1, concept: I2, applicability: applicable, evidence_refs: [O1] }]
hypotheses: [{ id: HYP1, claim: priority_may_delay_status_detection, status: hypothesized, evidence_refs: [O1] }]
readiness: { investigation: open, sufficient_for: [], unknowns: [test_readiness, constraints] }
decision: { action_ref: ACT-DASH-TEST, feasibility: undetermined, recommendation: conditional, authorization_status: pending, execution_state: not_started }
validation:
  criteria:
    - { id: V1, target: correct_incident_and_component_identification, method: comparative_task_test, threshold: to_be_set_before_test }
    - { id: V2, target: access_and_detail_availability, method: access_and_regression_check, threshold: to_be_set_before_test }
  state: not_started
  results: []
modules: {}
history: []
```

Criteria shown are candidates; freeze thresholds and conditions before starting. Complete the action checks and confirm permission first. A production release needs its own record and evidence.


## 8. Machine-readable support

`tools/policy_gate.py` implements only the structural action-gate consistency rules above. It cannot establish factual constraint applicability, sufficient evidence, legal authorization, causal truth or scientific validity. Its unit tests exercise guard behavior using synthetic inputs. Pilot analysis tooling reports observations supplied by facilitators; it does not score narrative answers automatically. No data means no empirical result.
