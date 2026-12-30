# System architecture

```mermaid
flowchart LR
  Browser[Student browser] --> Kit[SvelteKit loads / actions / endpoints]
  Kit --> Auth[Database session and student role validation]
  Auth --> Services[Student-owned queries and transactional assessments]
  Services --> Neon[Shared Neon PostgreSQL]
  Browser --> Graph[Cytoscape neighborhood graph]
  Browser --> Charts[ECharts with accessible tables]
  Browser --> Media[Approved Cloudinary images]
  Adapter[Unexposed AI adapters] -. pending budget and policy integration .-> Providers[OpenRouter / Groq]
```

- `src/hooks.server.ts`: correlation IDs, session validation, same-origin mutation enforcement, no-store and security headers.
- `src/lib/server/db`: lazy Neon Pool and Drizzle connection; query-only canonical projections. Interactive transactions use the Neon WebSocket transport. Credentials stay in Node's environment.
- `src/lib/server/auth`: versioned scrypt interoperability and SHA-256 opaque session-token storage. Student cookies are app-scoped. Every authenticated request checks account status, session scope/revocation/expiry, and an unexpired student role.
- `src/lib/server/learning`: published curriculum and classroom visibility; own-record reads; approved material filtering.
- `src/lib/server/assessment`: assignment validation, attempt creation lock, ownership-scoped row lock, atomic answer persistence and server scoring. Important writes do not accept browser identity or scores.
- `src/lib/server/ai`: separate OpenRouter and Groq request mappings, bounded input/output and errors. No public tutor endpoint is exposed yet.
- `src/lib/components`: progressively loaded Cytoscape and modular ECharts. Text alternatives accompany visualizations; user and AI text are escaped, never rendered with raw HTML.

Production target: Node adapter behind an HTTPS reverse proxy. Set the external `ORIGIN`, a 64 KiB body limit, and a distributed edge rate limit. The in-process limiter is supplemental, not a distributed control. PostgreSQL login counters protect existing accounts across instances.

Known architectural work: durable AI budget reservations, assessment content snapshots/version pins, operational audit coverage, scalable paginated learning queries, approved reset-email delivery, and complete shared learning-engine integration.
