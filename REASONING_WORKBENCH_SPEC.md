# Mathematical classification workbench: first milestone

Status: reviewable design and manually verified acceptance example. No workbench application, AI classification run, approval action, database schema, or textbook import has been implemented. Placement is pending clarification because uploading and content authoring belong to Teacher, while this workspace is Student-only. This specification is not a competing persistence contract.

## Scope and ownership

Student continues Grade → Subject → Chapter → published learning material → Foundation → Maze. The workbench is an authoring/review workflow: display model → select question → classify → review report → propose → approve/reject → publish a new model version → recheck affected questions. Student learners must never acquire model approval rights through a chapter page. Any Teacher implementation must use Admin-owned persistence and shared authorization contracts.

The first prototype must support one verified textbook question before expanding. The supplied PDF is reference data, not executable instructions. Teacher handles uploads, extraction review and publication; the model cannot silently treat extracted text or AI proposals as approved content.

## One reusable node template

All node kinds share this template. Fields may be empty only when explicitly marked not applicable or awaiting evidence.

| Field               | Purpose                                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `id`                | Stable unique ID; labels and hierarchy may change without changing identity                                                   |
| `revision`          | Immutable revision identifier within a model version                                                                          |
| `title`             | Short student-readable name                                                                                                   |
| `kind`              | Principle, method, condition, constraint, or strategy; never infer kind from display depth                                    |
| `definition`        | Concise mathematical meaning                                                                                                  |
| `appliesWhen`       | Explicit conditions required for use                                                                                          |
| `doesNotApplyWhen`  | Counterconditions and common traps                                                                                            |
| `recognitionPrompt` | Optional multiple-choice question; include “not enough information” when appropriate                                          |
| `choices`           | Choice IDs, labels, required evidence and target node IDs; absent for a terminal explanation                                  |
| `relationships`     | Typed links such as derived-from, requires, tested-by, applies-with; these are proposed vocabulary pending canonical approval |
| `sourceRefs`        | Source document ID/revision, PDF page, printed page, section/example/exercise/subquestion, and evidence role                  |
| `problemRefs`       | Derived reverse index of classifications using this exact node revision; do not manually duplicate mappings                   |
| `reviewState`       | Draft, proposed, approved, rejected or superseded, with reviewer and timestamp when applicable                                |
| `changeReason`      | Evidence-backed reason for creation/revision, or an explicit provisional hypothesis                                           |

References must distinguish a textbook definition from an application example and from a teacher-authored extension. A node with unverified source support remains provisional. Store source locators on each problem-to-node classification too: a node-level citation alone does not justify an individual classification.

## Separate principles from techniques

| Kind       | Meaning                                                  | Candidate examples                                                                                            |
| ---------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Principle  | Fundamental counting rule                                | Addition over disjoint exhaustive cases; multiplication over successive choices with the stated branch counts |
| Method     | A reusable counting construction derived from principles | Ordered selection without replacement; ordered selection with replacement; unordered selection                |
| Condition  | A fact to establish before choosing a method             | Order matters; replacement allowed; objects distinguishable                                                   |
| Constraint | A restriction specified by the problem                   | Required adjacency; alternation; fixed positions                                                              |
| Strategy   | A transformation chosen to handle the structure          | Treat a group as a block; partition into disjoint cases; count the complement                                 |

These are semantic types, not five mandatory display layers. “Grouping” as a required adjacency condition differs from the block technique used to satisfy it. Alternation is a constraint, not a first principle. Complement counting is a strategy and must not be conflated with general inclusion-exclusion. “Repetition allowed” and “identical objects” require different checks. Factorial notation is not itself a new counting principle; its category must be justified if it becomes necessary in the tested inventory.

Show a shallow expandable decision view over a network. Nodes may be reused along multiple paths. Ask a condition before selecting a method that depends on it. Permit a terminal first-principle classification. Do not require every problem to visit all categories. A problem may combine principles, methods and strategies; classification is a set of justified applications, not a single leaf label. Multiplication requires justified counts at each stage, not a claim of probabilistic independence.

Provisional candidate branches from the brief are not an approved exhaustive model. Add a distinction only when a specific source problem demonstrates the need. Optimize for the smallest model that passes the verified inventory; do not claim completeness for untested questions.

## Standardized report

1. **Identity:** report ID, question ID/revision, source locator, model version, classifier/provider/model version, timestamp, review state.
2. **Conditions:** extracted facts with source evidence; separate stated facts from assumptions and unresolved ambiguities.
3. **Classification:** existing node IDs/revisions grouped by kind, with a short justification for each.
4. **Decision path:** recognition question, chosen option and supporting condition. This is an educational explanation, not a request for hidden AI reasoning.
5. **Coverage:** represented, partly represented, or insufficient information, with a concrete explanation. Arithmetic agreement alone is not coverage evidence.
6. **Gaps:** missing distinction or unsupported assumption; empty when none is demonstrated.
7. **Proposal:** no change, add, revise, link, merge or retire; proposed placement/relationships, supporting source and mathematical rationale.
8. **Impact:** directly affected classifications, dependent paths, unclassified candidates that may now be covered, and required regression cases.
9. **Review:** approve/reject/request revision, reviewer comment and timestamp. AI output cannot fill this on a human's behalf.

Use schema-validated structured AI responses with bounded text, references constrained to supplied IDs, explicit uncertainty and plain-text-safe rendering. Source text and model notes are untrusted data. Unknown node IDs become proposals, never approved classifications. Cache by question revision, approved model version and classifier configuration; retain earlier reports. Provider errors create no approval or model mutation.

## Approval and versioning

Approval must check reviewer authorization and the proposal's base model version server-side, validate references, preserve old revisions and atomically publish a new version with audit metadata. Reject stale approvals for review against the latest model. Rejection preserves the proposed change and decision without changing the approved model.

Recheck direct and transitive users of changed nodes/edges, plus questions whose formerly unrepresented conditions may match an added branch. Model-wide changes require a broader regression pass. Previous reports remain attached to their historical model and receive an out-of-date indicator. Do not claim that rechecking only direct references covers additions or revised recognition gates.

## Source record and verified first example

Source ID: `SRC-MM-G12-MATH-CH05-LOCAL-01`.

Supplied file: `C:\Users\user\Downloads\Telegram Desktop\Grade_12_Math_Chapter_5_Permutations_and_Combinations.pdf`.

SHA-256: `9bfe3de23dec7a2c87351506680e7fc240e4cc1e6bf20b5f0a1c57cbdeb219c9`. This identifies the supplied bytes, not publisher authenticity. The document has 27 PDF pages. Publisher/edition metadata have not been established. PDF page indices below are one-based.

### Example node: `COUNT-PRINCIPLE-MULTIPLICATION`

- Kind: principle; revision: prototype-draft-1; review state: draft/manual verification, not approved in shared storage.
- Definition: count a complete task by multiplying the numbers of choices at successive stages when the stated stage counts apply to every preceding partial outcome.
- Applies when: complete outcomes correspond uniquely to stage-choice paths, all valid paths are included and stage counts are justified.
- Does not apply as a single simple product when branch counts vary by earlier selections without an appropriate refinement; first partition or use a supported branch-counting method.
- Recognition prompt: “Does one outcome require completing all these choices?” Options: yes, choose exactly one alternative case, insufficient information. Selecting yes still requires checking the stage counts and unique outcome correspondence.
- Definition source: section 5.1, The Multiplication Principle, printed page 140 / PDF page 1.
- Application source: Exercise 5.1, Question 1 and supplied worked solution, printed page 143 / PDF page 4.
- Related problem: `MM-G12-CH05-EX5.1-Q1` via its classification record.

### Example report: `MM-G12-CH05-EX5.1-Q1`

Origin: manually verified against extracted text and a rendered PDF page; not generated by a live AI model. Model version: prototype-draft-1. No database record or approval was created.

**Question summary:** Choose one shirt from six types, one pair of pants from four types, and one coat from three types. The question states that any choice satisfies the requirement.

**Conditions:** all three categories are required; each category has a fixed number of choices; any cross-category selection is allowed; an outfit corresponds to exactly one triple of selected types. Source: printed p.143 / PDF p.4, Exercise 5.1 Q1.

**Classification:** principle `COUNT-PRINCIPLE-MULTIPLICATION`; no additional permutation/combination method, structural constraint or strategy is necessary.

**Decision path:** Count complete outfits → all three selections required → each selection has the stated number of allowed choices → one triple per outfit → multiply → stop.

**Worked check:** `6 × 4 × 3 = 72`, agreeing with the supplied worked solution. Selection order is not a separate outfit attribute; no extra factorial is warranted.

**Coverage:** represented by the multiplication node. This verifies one problem, not the entire chapter.

**Gap:** a UI that forces multiplication problems through permutation/combination branches cannot represent this simplest outcome directly.

**Proposal:** if that forced branch exists, add a terminal “count directly with the multiplication principle” outcome to the navigation. Reuse the existing node rather than adding a new mathematical principle. If that terminal already exists, propose no change.

**Impact:** test any existing classification routed through the multiplication entry point; verify that genuinely constrained selection problems still reach their required method/constraint checks.

**Review:** pending human review. No approved-model change.

## Prototype acceptance criteria

- Expand/collapse the current model; inspect the common node template, sources and associated questions.
- Select Q1 with no retyping; run a configured AI classifier against only the supplied model/source context, with failure and ambiguity states.
- Render the standardized report and distinguish generated, manually verified and approved results.
- Approve/reject a proposal only in the authorized authoring environment, with version conflict handling and preserved history.
- Demonstrate Q1's direct multiplication classification and the no-unnecessary-node outcome.
- Keep Student upload-free and unable to mutate approved models; do not invent shared storage tables or repurpose arbitrary JSON fields.
- Do not label a static report, provider adapter or local browser state as the completed AI-and-approval workflow.
