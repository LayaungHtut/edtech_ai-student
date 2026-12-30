import { describe, expect, it, vi } from 'vitest';
import { GroqAdapter, OpenRouterAdapter } from './provider';
const request = {
	model: 'configured-model',
	approvedContext: 'Approved concept explanation.',
	question: 'Why does this work?',
	maxTokens: 300,
	timeoutMs: 1000
};
describe('provider contracts', () => {
	it('maps provider-specific token parameters and returns validated plain text', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
			new Response(
				JSON.stringify({
					choices: [{ message: { content: 'Consider the first step.' } }],
					usage: { prompt_tokens: 12, completion_tokens: 8 }
				})
			)
		);
		const result = await new GroqAdapter('test-key', fetcher).complete(request);
		expect(result.text).toBe('Consider the first step.');
		const body = fetcher.mock.calls[0][1]?.body;
		expect(typeof body).toBe('string');
		if (typeof body !== 'string') throw new Error('Expected JSON request');
		expect(JSON.parse(body)).toMatchObject({
			max_completion_tokens: 300,
			stream: false
		});
		expect(fetcher.mock.calls[0][0]).toBe('https://api.groq.com/openai/v1/chat/completions');
	});
	it('handles rate limits without exposing provider messages', async () => {
		const fetcher = vi
			.fn<typeof fetch>()
			.mockResolvedValue(new Response('secret provider detail', { status: 429 }));
		await expect(
			new OpenRouterAdapter('test-key', fetcher).complete(request)
		).rejects.toMatchObject({ code: 'rate_limited' });
	});
	it('rejects malformed output', async () => {
		const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{"choices":[]}'));
		await expect(
			new OpenRouterAdapter('test-key', fetcher).complete(request)
		).rejects.toMatchObject({ code: 'invalid_output' });
	});
	it('handles network failure', async () => {
		const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error('network'));
		await expect(new GroqAdapter('test-key', fetcher).complete(request)).rejects.toMatchObject({
			code: 'unavailable'
		});
	});
});
