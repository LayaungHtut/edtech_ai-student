# Shared database integration

## Canonical source

Read-only inspection on 2027-01-01 used:

- `D:\Education_AI\edtech_ai_admin\src\lib\server\db\schema\{identity,academic,classroom,content,assessment,learning,platform,reasoning}.ts`
- Admin `docs/AUTHENTICATION_SPEC.md`, `DATABASE_MIGRATION_POLICY.md`, `API_CONTRACTS.md`, `BUSINESS_RULES.md`, `LEARNING_ENGINE_SPEC.md`, `AI_INTEGRATION_SPEC.md`.
- Admin `src/lib/server/db/seed-system.ts` for the confirmed `registration.self_signup_enabled` key and `{ enabled: boolean }` payload.

Query-only projections in `src/lib/server/db/schema.ts` now cover Admin's `chapter_assessment_configs`, `assessment_question_revisions`, `reasoning_models`, `reasoning_model_versions`, `reasoning_node_revisions`, `reasoning_node_relationships`, `question_classification_reports`, `classification_node_links`, `source_locators`, and `source_documents` tables.

## Role & ownership boundaries

- **Admin** owns schema/migrations, institutions, classrooms, curriculum taxonomy, and active `classroom_memberships` enrollments.
- **Teacher** exclusively uploads and publishes class lecture materials (`teaching_materials` with `source_scope = 'teacher'`, `classroom_id`, `status = 'published'`, and linked `media_assets`) and configures classroom chapter assessments.
- **Student** reads only published content and assessments authorized by the student's validated session and active `classroom_memberships`, enforcing strict Class A vs. Class B isolation with no lecture upload/authoring endpoints.

The Teacher documentation was also inspected but its earlier missing-schema audit was stale; actual Admin schema files were used. Contracts were changing during development: rerun compatibility checks before deployment.

## Local projection policy

`src/lib/server/db/schema.ts` defines only used tables/columns. Omitted columns depend on Admin defaults. Read-only enum fields may be projected as strings; write enums use confirmed canonical values. These are query projections, not a migration schema. Foreign keys, unique indexes and defaults remain Admin-owned. Do not run Drizzle generate, push, or migrate here.

The read-only checker parses schema source without importing or executing sibling code:

```sh
node scripts/check-schema.mjs D:/Education_AI/edtech_ai_admin/src/lib/server/db/schema
```

It checks table and column names only. It does not prove PostgreSQL types, constraints, installed migration version, runtime authorization, or interoperability. Verify those against an approved staging database. The local profile upsert requires Admin's existing unique `profiles.user_id`; session token uniqueness and normalized email uniqueness likewise depend on canonical constraints.

## Missing or incomplete contracts

| Requirement                                       | Current canonical limitation                                                                                   | Student behavior                                                          |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Confidence and primary/secondary error categories | No dedicated response fields or approved JSON payload mapping                                                  | Does not collect or fabricate these values                                |
| Question objectives and genuine unseen checks     | Concept mappings exist; objective mapping, exposure and question-family provenance are incomplete              | Does not label ordinary questions as unseen                               |
| Mistake lifecycle                                 | `mistake_records` provides `resolved_at`, not five lifecycle states or evidence thresholds                     | Reads active records; never resolves locally                              |
| Mastery                                           | Weights/thresholds described; confidence, evidence independence and exact state-transition rules incomplete    | Reads stored records; never recalculates locally                          |
| Retention                                         | Intervals and bounded ease described, but full update formula and recall rubric unspecified                    | Displays existing dates; creates no schedule/curve                        |
| New practice modes                                | Enum is `adaptive/remediation/drill/mixed_review`, not Explain/Derivation/Unseen/Teach Back                    | Does not invent enum values or repurpose JSON payloads                    |
| Hints                                             | Events and authored hints exist; comprehensive teacher availability, maximum-level and evidence policy missing | Does not reveal assessment hints or count assisted answers as independent |
| Assessment snapshots                              | Attempts lack immutable question/answer-key version references                                                 | Needs Admin snapshot contract before production assessment use            |
| AI budgets                                        | Usage logs/config exist; durable reservation and model-pricing contracts incomplete                            | Provider adapters remain unexposed                                        |
| Notifications/teacher feedback                    | Notification table exists; event vocabulary and feedback/problem-set contracts incomplete                      | Reads own notifications and classrooms only                               |

## Connection

Copy `.env.example` to `.env`, configure **the same approved staging Neon database** used by Admin, and run Admin-owned migrations from Admin under its policy. Do not paste secrets into documentation. No database or migration was created or applied during this implementation.

Before acceptance, provision two students and a teacher in staging; test cross-student attempts/notifications/profile access, dropped enrollment, archived rooms, unpublished ancestry/materials, expired roles, session revocation, duplicate concurrent submit/start, and shared teacher visibility. This repository does not create test users in production.
