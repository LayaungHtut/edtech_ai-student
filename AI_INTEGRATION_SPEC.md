# AI integration

`src/lib/server/ai/provider.ts` contains server-only adapters for OpenRouter and Groq. Requests are non-streaming. OpenRouter uses `max_tokens`; Groq uses `max_completion_tokens`. Model IDs must be supplied by approved configuration; there is no hardcoded default model or assumption of equivalent model/tool capabilities. UnoRouter is absent pending official API verification.

Each adapter bounds context/question size, output tokens, timeout and response bytes. It validates response content and token usage with Zod and maps network, provider, malformed-response and rate-limit failures to safe errors. Keys are constructor inputs from future server configuration, never public variables. Provider tests use mocked HTTP, not paid requests.

The adapters are **not connected to a public route**. Before enabling a tutor:

1. Resolve effective platform/classroom/student policies and supported model capabilities.
2. Load only authorized, published concept content, prerequisites, permitted learning evidence and goals. Minimize personal information, including free-text submissions.
3. Reserve estimated budget atomically across instances, including global daily cap, provider daily cap and monthly spend. Define approved model prices and reconcile actual usage.
4. Record canonical AI usage logs with correlation ID, provider/model/task, usage, latency, status and cost; do not log raw personal prompts by default.
5. Define fallback order and retry semantics without duplicate charges or ignoring budgets.
6. Render escaped plain text or a strictly sanitized approved renderer. Model assertions cannot mutate mastery, retention or mistake resolution.
7. Respect progressive hint policy and active-assessment solution restrictions. Ground answers in approved reference text; unsupported claims must express uncertainty.

References checked during development: [OpenRouter chat API](https://openrouter.ai/docs/api/api-reference/chat/create-a-chat-completion), [Groq compatibility](https://console.groq.com/docs/openai). Official Svelte references: [authentication](https://svelte.dev/docs/kit/auth), [hooks](https://svelte.dev/docs/kit/hooks), [form actions](https://svelte.dev/docs/kit/form-actions). The installed SvelteKit 3 package uses `#lib` subpath imports, hook types from `@sveltejs/kit/hooks`, and form attachments.
