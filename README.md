# Learnwise · Student

An independent curriculum-based student application built with SvelteKit, TypeScript, Tailwind, Drizzle, Neon, Zod, Cytoscape and ECharts. Student records use the shared Admin-owned database.

**Status: integration baseline, not the complete platform.** Auth, curriculum, content views, timed MCQ assessments and existing-record views have implementation code. Live database behavior needs staging validation. AI tutoring, adaptive learning, hints, unseen verification, mistake resolution and retention scheduling remain gated by missing shared contracts. See [module status](STUDENT_MODULES.md) and [roadmap](DEVELOPMENT_ROADMAP.md).

## Run locally

Use Node 26 and npm (matching this workspace).

```sh
npm ci
npm run dev
```

The app runs without credentials and clearly displays disconnected/signed-out states. For live functionality, copy `.env.example` to `.env` and supply the approved shared staging `DATABASE_URL`. The dev/start scripts load `.env` server-side. Obtain Admin-provisioned roles, published content, classroom enrollments and assessment assignments. Do not create a separate database or run migrations here.

## Verify

```sh
npm run check
npm run lint
npm run test:unit -- --run
npm run build
npx playwright install chromium
npm run test:e2e
node scripts/check-schema.mjs D:/Education_AI/edtech_ai_admin/src/lib/server/db/schema
```

The schema checker compares table/column names without executing sibling code. It does not replace database type/constraint checks or multi-user integration tests. Unit/provider tests make no paid AI requests. Browser tests expect an unconfigured database and run the production preview.

## Deploy

On Vercel, `vercel.json` selects the SvelteKit framework and clears the static output-directory override. The build selects `@sveltejs/adapter-vercel` when Vercel sets `VERCEL=1`, producing `.vercel/output` with server functions and static assets. Commit the configuration and lockfile, then redeploy. In Project Settings, use this repository's root, the SvelteKit framework, Node 26, and no custom `public` output directory. Configure `DATABASE_URL` and other server secrets in Vercel's environment settings for the intended deployment environment; local `.env` files are not deployed. See the [SvelteKit Vercel adapter](https://svelte.dev/docs/kit/adapter-vercel) and [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json) documentation.

For standalone Node hosting (without `VERCEL=1`), the Node adapter builds to `build/`; run `npm start`. Set `DATABASE_URL`, external HTTPS `ORIGIN`, `BODY_SIZE_LIMIT=65536`, `HOST` and `PORT` in that hosting environment. Use TLS at the proxy and an edge rate limiter for authentication and future AI endpoints. App cookies are first-party `HttpOnly`, `SameSite=Lax`, secure in production. Do not pass secrets through public environment variables.

Deployment-fix verification (2026-12-31): the Node build and 25 unit/component tests pass; all seven browser checks pass before the existing Windows shutdown hang. Svelte checking has no errors; the existing layout deprecation warning and lint error remain. The Vercel adapter reaches function generation locally but Windows denies its required symbolic link (`EPERM`), so a completed Linux/Vercel build is still required. npm reports four development-dependency advisories in the adapter's tracing/archive dependencies; no forced downgrade or major-version override was applied.

Do not deploy with student data until staging ownership/concurrency checks, immutable assessment content and the security prerequisites in [business rules](BUSINESS_RULES.md) pass. No deployment or migration was performed by this implementation.

## Documentation

- [Project overview](PROJECT_OVERVIEW.md)
- [System architecture](SYSTEM_ARCHITECTURE.md)
- [Student modules](STUDENT_MODULES.md)
- [Database integration and missing contracts](DATABASE_INTEGRATION.md)
- [API contracts](API_CONTRACTS.md)
- [Business rules](BUSINESS_RULES.md)
- [Learning engine](LEARNING_ENGINE_SPEC.md)
- [AI integration](AI_INTEGRATION_SPEC.md)
- [Development roadmap](DEVELOPMENT_ROADMAP.md)

The Svelte MCP tools specified by `AGENTS.md` were unavailable during implementation. Local Svelte/TypeScript compiler validation was used; this is not an MCP autofixer result.
