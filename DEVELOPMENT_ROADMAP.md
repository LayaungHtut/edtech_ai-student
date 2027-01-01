# Development roadmap and acceptance gates

| Phase                           | Current state                                                                                 | Next acceptance gate                                                                                         |
| ------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1 Foundation/design             | Responsive student shell, local fonts, accessible controls/empty states, Node adapter         | Browser checks and visual review                                                                             |
| 2 Auth/database                 | Canonical query projections, session/login/signup/profile/reset redemption code               | Staging DB, screening-service connectivity, reset delivery and audit coverage                                |
| 3 Dashboard/curriculum          | Real-record loaders, enrollment/published visibility, grade/subject/chapter navigation        | Cross-student and cross-classroom staging tests; search and aggregate/pagination improvements                |
| 4 Graph/five modes              | Immediate-neighborhood Cytoscape, five content views, objectives/media, explicit lesson event | Approved content fixtures, rich content renderer and mode interaction policy                                 |
| 5 Assessment                    | Timed single-answer attempts, draft saving, transactional scoring and finalization            | Immutable version contract; concurrency/replay/assignment tests against staging; confidence/error extensions |
| 6 Tutor/friction                | Provider adapters only                                                                        | Effective settings, durable budgets/logging, grounding and hint persistence                                  |
| 7 Mistakes                      | Active stored evidence view                                                                   | Canonical diagnosis taxonomy and five-state resolution rules                                                 |
| 8 Adaptive/mastery              | Read stored mastery; assigned practice checks                                                 | Executable shared engine and unseen-question provenance                                                      |
| 9 Retention                     | Read existing schedules                                                                       | Exact scheduling/recall/decay contracts and retention integration                                            |
| 10 Analytics/history/classrooms | Mastery/assessment charts, events, enrolled rooms, notification read state                    | Complete aggregates, preferences, teacher feedback/problem sets/announcements                                |
| 11 Security/testing/deployment  | Source checks, unit tests, browser/HTTP tests, Node build configuration                       | Staging integration, production rate limiting, performance/accessibility and deployment acceptance           |

## Outstanding integration dependencies

- Chapter foundation/Maze assessment mappings, pass eligibility/version/retry rules, and feedback-release policy; see [Chapter learning flow](CHAPTER_LEARNING_FLOW.md). Grade → subject → chapter browsing and chapter learning stages are implemented; foundation/Maze execution is not.

- Confirm the configured database is approved staging, designate disposable fixtures, and verify Admin-applied migrations/system roles.
- Versioned canonical learning engine, question provenance and assessment snapshots.
- Approved AI task/price/budget policy and keys; reset-email delivery.
- Teacher feedback/problem-set/announcement and notification-preference contracts.
- Svelte MCP tools required by AGENTS.md were not available in this session. Local compiler checks were used; MCP autofixer verification remains outstanding.

## Verification boundaries

Latest local verification (2026-12-30): Svelte check reports zero errors/warnings; formatting and lint pass; 25 unit/component tests pass; the Node production build completes and the direct Vite build exits successfully. All seven browser/HTTP checks report passing, but the Windows Playwright web-server shutdown hangs in this environment and required interruption. A clean browser-runner exit remains an acceptance item. The read-only schema checker matches all 31 local table projections to canonical column names; this does not verify types or deployed migrations. The production dependency audit reports zero vulnerabilities.

Pure scoring, input rejection, password encoding, provider failure handling and local rate-limiter tests are executable without a database. HTTP/browser tests cover signed-out states, redirects, unknown routes, origin checks and headers. These do **not** prove live account registration, ownership isolation across seeded users, concurrent transaction correctness, teacher interoperability or any unimplemented learning-engine feature.

Do not mark the master definition of done complete until every remaining contract and end-to-end integration gate is satisfied. No production deployment was performed.
