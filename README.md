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

The Node adapter builds to `build/`; run `npm start`. Set `DATABASE_URL`, external HTTPS `ORIGIN`, `BODY_SIZE_LIMIT=65536`, `HOST` and `PORT` in the hosting environment. Use TLS at the proxy and an edge rate limiter for authentication and future AI endpoints. App cookies are first-party `HttpOnly`, `SameSite=Lax`, secure in production. Do not pass secrets through public environment variables.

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
