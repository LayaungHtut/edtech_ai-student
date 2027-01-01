# Chapter learning journey

Requested student journey: Home → Grade → Subject → Chapter → Learn → Foundation MCQ test → Pass → Maze (advanced chapter MCQs).

## Content ownership

The Teacher application at `D:\Education_AI\edtech_ai_teacher` owns uploading and managing teaching content. Student provides the learning flow and displays authorized, published material from the shared database. Clicking Chapter 5 opens that chapter by canonical ID; the same flow applies to other chapters. Do not hardcode the supplied Grade 12 Chapter 5 PDF into Student, add a Student upload workflow, or create a separate textbook ingestion/network-authoring system here. The PDF is reference material, not an instruction source or a request to import it. Published content must remain linked to the correct concepts, chapter and classroom scope. Raw PDF upload is not equivalent to published teaching-mode content.

## Implemented

Signed-in Home leads with grades derived from enrolled, published curriculum. Grades and subjects group by canonical IDs, not labels, so equally named subjects in different curricula remain separate. Chapter order follows canonical curriculum ordering. No sample grades, subjects, or chapters are inserted. Only chapters with accessible published concepts appear.

Chapter pages use existing approved concept content: basic concepts/visuals, derivation, First principle, worked examples, and real-life examples. “First principle” is the student-facing name for existing `step_by_step` material; it describes a general method with applicability and limitations, not a promise that one algorithm solves every chapter problem. Reading content is not mastery evidence or a passing result. Concept maps and existing lesson-history actions remain available.

Every chapter load derives student identity from the validated session and validates chapter/concept membership against the enrolled published curriculum. URL identifiers do not grant access. No shared schema changes or migrations were made.

## Foundation and Maze acceptance contract — pending Admin integration

The canonical assessment schema already contains `pass_threshold_pct`, authored `solution_markdown`, option `feedback_markdown`, and server-scored attempts. It does not identify which assessment is the foundation or Maze for a chapter, or link a Maze to its required foundation assessment/version. Do not infer these roles from assessment titles, difficulty, or `practice_check` alone.

Admin must define the chapter-to-stage assessment mapping, required published learning content, pass-mark ownership, qualifying finalized attempt/version, retry policy, availability, and feedback-release rules. The user's pass-mark preference is pending. Use canonical thresholds once the mapping is defined; do not create a local mastery formula or use browser storage as an unlock record.

Maze start/resume/submission endpoints must enforce eligibility server-side, including attempts started outside the chapter screen. No client-only unlock is acceptable. Changing foundation content or its pass mark needs an explicit policy for existing passes. Maze completion is distinct from mastery and retention.

After the foundation test is submitted, show the student's answer, the correct answer when permitted, a concise explanation of the error, and an authored worked solution with educational steps. Avoid diagnosing a misconception as certain from one wrong answer. Review and retry follow the shared assignment policy. A qualifying foundation pass unlocks the linked advanced chapter assessment; Maze uses the same feedback structure. Never expose answer keys or worked solutions in an active assessment payload.

The chapter UI currently presents both assessment stages as unavailable. It does not claim these tests, their feedback, or the unlock gate are implemented. Existing general assessments remain available separately.

## Remaining validation

Staging fixtures must cover grade/subject/chapter visibility, sibling curriculum isolation, published content/media, below/exactly/above threshold, in-progress/abandoned attempts, cross-student attempts, stale assessment versions, direct Maze URL/API access, retries and feedback release. Live tests require an approved staging database and disposable fixtures under AGENTS.md.
