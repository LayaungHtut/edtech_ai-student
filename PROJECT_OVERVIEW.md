# Learnwise Student Application

Independent SvelteKit/TypeScript application in `D:\Education_AI\edtech_ai_student`. Admin owns the shared schema and migrations; Student owns its deployment and student-facing routes. No sibling runtime imports, new database, seed records, or migrations were introduced.

The intended learning cycle is concept exploration → evaluation → evidence-aware diagnosis → adaptive practice → feedback → unseen reevaluation → retention. This implementation is an integration baseline, **not the complete learning platform**.

Implemented code includes student authentication, registration when enabled by Admin, reset-token redemption, profile/password changes, enrollment-scoped curriculum browsing, five teaching-content views, local concept graphs, timed single-answer assessments, autosave/scoring, and views of existing learning records. The interface never substitutes mock student data for an unavailable service.

The canonical contracts found under Admin provide the core tables but do not fully specify the requested learning engine. `DATABASE_INTEGRATION.md` lists concrete gaps; `DEVELOPMENT_ROADMAP.md` distinguishes implementation from acceptance verification. Local environment files now contain database configuration. Its staging designation and disposable fixture scope have not been confirmed; database-dependent paths still require authorized staging validation.
