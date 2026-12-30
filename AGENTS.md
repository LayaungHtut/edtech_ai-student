## Project Configuration

## Student application boundaries

- Work only inside this independent Student project. Read canonical contracts when needed; never modify sibling projects or import their code.
- Admin owns schema/migrations. `src/lib/server/db/schema.ts` is a query-only projection, never a migration source. No `db:push`, `db:migrate`, seeds, or new database here.
- Use npm and the existing SvelteKit 3 setup. Local imports use `#lib/...` with explicit file extensions; form enhancement uses attachments.
- Keep credentials, DB access, answer keys and provider requests under `src/lib/server` or server routes. Derive identity from validated database sessions.
- Never invent local mastery, retention, unseen-question or mistake-resolution rules. Read `DATABASE_INTEGRATION.md` and `LEARNING_ENGINE_SPEC.md` before implementing those features.
- Do not count unavailable views or provider adapters as completed learning features. Keep `STUDENT_MODULES.md` and `DEVELOPMENT_ROADMAP.md` accurate.
- Run `npm run check`, `npm run lint`, `npm run test:unit -- --run`, `npm run build`, and `npm run test:e2e`. Browser tests require `npx playwright install chromium` first. A build is required before e2e.
- Never run live database tests without a designated staging connection and fixture scope. Current offline tests do not prove shared DB behavior.

---

- **Language**: TypeScript
- **Package Manager**: npm
- **Add-ons**: prettier, eslint, vitest, playwright, tailwindcss, ai-tools

---

You are able to use the Svelte MCP server, where you have access to comprehensive Svelte 5 and SvelteKit documentation. Here's how to use the available tools effectively:

## Available Svelte MCP Tools:

### 1. list-sections

Use this FIRST to discover all available documentation sections. Returns a structured list with titles, use_cases, and paths.
When asked about Svelte or SvelteKit topics, ALWAYS use this tool at the start of the chat to find relevant sections.

### 2. get-documentation

Retrieves full documentation content for specific sections. Accepts single or multiple sections.
After calling the list-sections tool, you MUST analyze the returned documentation sections (especially the use_cases field) and then use the get-documentation tool to fetch ALL documentation sections that are relevant for the user's task.

### 3. svelte-autofixer

Analyzes Svelte code and returns issues and suggestions.
You MUST use this tool whenever writing Svelte code before sending it to the user. Keep calling it until no issues or suggestions are returned.

### 4. playground-link

Generates a Svelte Playground link with the provided code.
After completing the code, ask the user if they want a playground link. Only call this tool after user confirmation and NEVER if code was written to files in their project.
