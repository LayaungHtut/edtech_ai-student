# Chapter learning journey

Requested student journey: Home → Grade → Subject → Chapter → Learn → Foundation MCQ test → Pass → Maze (advanced chapter MCQs).

## Content & enrollment ownership

- **Admin (`D:\Education_AI\edtech_ai_admin`)** owns the canonical Neon PostgreSQL schema, migrations, institutions, classrooms, and student/teacher enrollment assignments (`classroom_memberships`).
- **Teacher (`D:\Education_AI\edtech_ai_teacher`)** exclusively owns uploading, authoring, and publishing lecture materials (`teaching_materials` with `source_scope = 'teacher'`, linked `media_assets`), configuring chapter Foundation/Maze assessments (`chapter_assessment_configs`), and publishing classroom-scoped reasoning models.
- **Student (`edtech_ai_student`)** is strictly read-only on lectures and reasoning models—no upload or authoring UI or endpoints exist here. Students consume published Teacher-uploaded lectures and canonical curriculum materials strictly scoped to their active enrolled `classroom_memberships` (`role = 'student'`, `status = 'active'`). Strict classroom isolation guarantees a student in Class A can never view Teacher-uploaded lectures or assessments belonging exclusively to Class B. Clicking any chapter opens it by canonical ID; no textbook PDFs are hardcoded into Student.

## Implemented

Signed-in Home leads with grades derived from enrolled, published curriculum. Grades and subjects group by canonical IDs, not labels, so equally named subjects in different curricula remain separate. Chapter order follows canonical curriculum ordering. No sample grades, subjects, or chapters are inserted. Only chapters with accessible published concepts appear.

Chapter pages use existing approved concept content: basic concepts/visuals, derivation, First principle, worked examples, and real-life examples. “First principle” is the student-facing name for existing `step_by_step` material; it describes a general method with applicability and limitations, not a promise that one algorithm solves every chapter problem. Reading content is not mastery evidence or a passing result. Concept maps and existing lesson-history actions remain available.

Every chapter load derives student identity from the validated session and validates chapter/concept membership against the enrolled published curriculum. URL identifiers do not grant access. No shared schema changes or migrations were made.

## Foundation and Maze progression — wired to canonical `chapter_assessment_configs`

Chapter stage progression is resolved exclusively from Admin's published `chapter_assessment_configs` table (preferring an active enrolled classroom override when present, else falling back to the canonical `classroom_id IS NULL` default). Foundation and Maze roles are never inferred from assessment titles, difficulty, or `practice_check`.

- **Honest unavailable state**: If a chapter has no published `chapter_assessment_configs` record (or either linked assessment is unpublished), `/chapters/[id]` displays both stages as unavailable rather than fabricating defaults.
- **Server-side Maze gating**: Maze unlock eligibility is evaluated strictly server-side in `src/lib/server/assessment/progression.ts` and enforced in `startChapterStageAttempt`, `startAttempt`, `getAttempt`, and `writeAttempt` — covering chapter actions, general assignment start, direct attempt URLs, and `/api/attempts/[id]/{save,submit}`. Unlock requires a finalized (`submitted` or `graded`) Foundation attempt meeting the effective `pass_threshold_pct` (`chapter_assessment_configs.pass_threshold_pct ?? assessments.pass_threshold_pct`), while respecting `foundation_change_policy` (`preserve_existing_passes`, `invalidate_on_version_bump`, `reevaluate_on_threshold_increase`), `classroom_transfer_policy` (`portable_same_curriculum`, `reverify_target_classroom`), availability windows, max attempts, and `retry_cooldown_minutes`.
- **Policy-governed post-submission feedback**: Active (`in_progress`) attempt payloads never include answer keys, option feedback, or worked solutions. Once finalized, `/assessments/attempts/[id]` evaluates `feedback_release_policy` (`after_submission`, `after_grading`, `after_due_date`, `never_keys`) server-side to display the student's answer, the correct answer when permitted, concise error explanation (never diagnosing a misconception as certain from a single wrong answer), and authored `solution_markdown`.
- **Mathematical Reasoning Network**: `/chapters/[id]` links directly to the student-facing **Reasoning Explorer** (`/reasoning`), backed by published `reasoning_model_versions`, supporting Forward Recognition (interactive decision tree via `recognition_prompt` and `choices_json`) and Reverse Recognition (reusable node reference cards + approved linked textbook examples via `classification_node_links` and `source_locators`, excluding any questions in active `in_progress` attempts and never exposing answer keys).

## Remaining staging validation

Staging fixtures must cover grade/subject/chapter visibility, sibling curriculum isolation, published content/media, classroom-override vs canonical `chapter_assessment_configs` precedence, below/exactly/above threshold, in-progress/abandoned attempts, cross-student attempts, stale assessment versions (`invalidate_on_version_bump` vs `preserve_existing_passes`), classroom transfer (`reverify_target_classroom`), direct Maze URL/API access, retry cooldowns, all four `feedback_release_policy` modes, and published `reasoning_model_versions` forward/reverse lookups. Live tests require an approved staging database and disposable fixtures under AGENTS.md.
