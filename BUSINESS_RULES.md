# Student business rules

1. Only active users with unexpired student roles and non-revoked, unexpired student-scope sessions receive authenticated access. Independent app cookies do not imply SSO.
2. Curriculum visibility requires active student membership and active classroom, matching assigned curriculum/subject/level, published ancestry and an active academic level. Teacher materials also require authorized classroom membership.
3. All student-owned queries use the session principal. Browser-supplied identity, score, mastery and session state are not authoritative.
4. Assessment start checks publication, assignment target, teacher classroom, availability, deadline and allowed attempts. Student-row locks serialize starts; attempt-row locks serialize saves/submissions. Final responses, scores and activity commit together.
5. Server timestamps control time. An expired attempt cannot save new answers; finalization scores existing drafts. Network failure leaves answers in browser memory; users must retry and avoid closing the page. No sensitive draft is written to browser storage.
6. Only published single-choice/true-false questions with exactly one correct option and valid positive points are scored. Unanswered questions receive zero assessment credit. This does not classify the error or establish mastery.
7. A distractor or wrong answer is evidence, not proof. No automatic conceptual-gap label, mistake resolution, mastery promotion or retention scheduling occurs without complete canonical rules.
8. Reading, mode selection, AI agreement, repeated-question success and heavily assisted success do not establish independent mastery.
9. Teacher/platform restrictions must be enforced before hints or AI modes are enabled. The UI cannot bypass unavailable server capabilities.
10. Approved content and AI output are rendered as escaped text; approved Cloudinary raster images require HTTPS, the Cloudinary delivery host and nonempty alternative text. No file uploads or arbitrary remote fetch feature is exposed.
11. Registration uses the Admin-owned self-signup setting. Password changes/reset revoke all user sessions across app scopes. Reset tokens are stored hashed and consumed transactionally.
12. No migration, seed, sibling modification or competing database is permitted from this app.

Production prerequisites include distributed rate limiting, immutable assessment content, and the staging acceptance suite. Do not interpret build success as clearance for production student data.

New passwords are screened on form submission through the [Pwned Passwords range API](https://haveibeenpwned.com/API/v3#PwnedPasswords). Only the first five SHA-1 hash characters are sent, with padded responses; full passwords, full hashes and identities stay local. Screening fails closed when unavailable. Scrypt remains the password-storage algorithm. Session duration and lockout settings use Admin’s security.session_ttl_hours payload, with its documented defaults when absent.
