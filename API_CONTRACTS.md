# Student application API

All mutations require same-origin requests. Identity is derived from a validated database session, never request bodies. UUIDs and payloads are validated. Dates are interpreted server-side. Personal responses use `Cache-Control: private, no-store`.

| Route                        | Method          | Behavior                                                                                  |
| ---------------------------- | --------------- | ----------------------------------------------------------------------------------------- |
| `/login`                     | GET / form POST | Database-backed student login; generic credential errors, account lockout                 |
| `/register`                  | GET / form POST | Signup only when canonical platform setting enables it; grants only existing student role |
| `/logout`                    | POST            | Revokes own current session and clears cookie                                             |
| `/profile?/profile`          | POST            | Update own profile names                                                                  |
| `/profile?/password`         | POST            | Verify current password, change it, revoke all app sessions                               |
| `/reset-password`            | POST            | Redeem existing single-use reset token; revoke all sessions                               |
| `/curriculum`                | GET             | Enrollment-scoped published concept directory                                             |
| `/concepts/[id]`             | GET             | Authorized concept, objectives, approved modes/media, nearby relationships                |
| `/concepts/[id]?/view`       | POST            | Record selected published teaching mode in canonical content-view activity                |
| `/assessments?/start`        | POST            | Validate assignment and attempt limit; resume or create under student lock                |
| `/assessments/attempts/[id]` | GET             | Own attempt only; no answer key, solution, or misconception mapping in active payload     |
| `/api/attempts/[id]/save`    | POST JSON       | Replace own draft answer set atomically before deadline                                   |
| `/api/attempts/[id]/submit`  | POST JSON       | Idempotent final scoring; late requests use only server-saved answers                     |
| `/notifications?/read`       | POST            | Mark only own notification as read                                                        |

Assessment JSON body:

```json
{ "answers": [{ "questionId": "uuid", "optionId": "uuid-or-null" }] }
```

`optionId` must be a UUID string or JSON `null`, not the illustrative text above. Maximum 300 answers / 64 KiB. Unknown body fields (including score/mastery/studentId/session) and duplicate questions are rejected. The draft endpoint replaces the answer set; clients serialize writes. Multi-tab edits currently use last committed write, not optimistic revision conflict detection.

Success: `{ "status": "in_progress" | "graded", "score": null | "percentage-string" }`. Repeated final submit returns persisted status/score. API failure: `{ "error": { "code": "HTTP_400", "message": "safe message", "correlationId": "uuid" } }`; origin failures use `FORBIDDEN`. Form actions use SvelteKit's standard action envelope.

No public AI, mastery-write, mistake-resolution or retention-scheduling endpoint exists. Adding credentials alone does not enable those features. Account reset issuance/email and SSO handoff are not implemented; separate-domain users can sign in directly with their shared credentials.
