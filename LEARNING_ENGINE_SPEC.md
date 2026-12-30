# Learning engine integration specification

The shared Admin engine is authoritative. Student currently records supported evidence and reads canonical outcomes; it does not introduce a parallel learning formula.

Admin specifies diagnostic/summative weight 1.0, practice 0.5, retention 0.8, age-rank decay `0.85^k`, and configurable hint penalties. It describes mastered/proficient/developing/struggling/decaying states. These are insufficient to implement the requested independence-aware state machine: confidence calculation, unseen provenance, mixed error handling, tie ordering, evidence windows, thresholds and rechecks need an executable versioned contract. Therefore none of these numbers is used for a local mastery update.

Canonical retention describes configured initial intervals, an ease-factor bound and remediation on failure. It does not fully define outcome grading, interval rounding, ease updates, hint effects or the decay model. Student displays `retention_schedules.next_review_at` unchanged. No speculative forgetting percentage or uniform calendar is generated.

Mistakes currently expose active/resolved timestamps. Requested states (Active, Improving, Awaiting verification, Resolved, Needs review again) need canonical persistence and transition rules. Independent unseen success with limited hints and a delayed retention check must be supported before resolution can be enabled.

Required practice integration:

- Explanation/Derivation/Teach Back generate formative evidence and follow-up questions, not mastery decisions.
- Unseen quizzes require objective equivalence and recorded exposure/question-family provenance; numerical substitutions are insufficient.
- Adaptive recommendations must cite actual prerequisite, mistake, performance, assistance and retention evidence using shared deterministic rules.
- Hint events must commit with authorized level/source/question/session and subsequent performance attribution. No full solution may leak through the active assessment payload.

The current dashboard offers existing scheduled reviews or curriculum exploration. It is not a completed adaptive recommendation engine. Assessment raw scoring is a separate supported operation and must not be confused with mastery calculation.
