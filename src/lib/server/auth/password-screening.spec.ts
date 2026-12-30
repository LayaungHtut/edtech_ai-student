import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { compromisedPassword } from './password-screening';

it('sends only a partial hash and rejects a compromised password', async () => {
	const password = 'Example-password-for-test-only!';
	const hash = createHash('sha1').update(password).digest('hex').toUpperCase();
	const fetcher = vi
		.fn<typeof fetch>()
		.mockResolvedValue(new Response(`${hash.slice(5)}:12\r\n${'0'.repeat(35)}:0`));
	expect(await compromisedPassword(password, fetcher)).toBe(true);
	expect(fetcher.mock.calls[0][0]).toBe(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`);
	expect(fetcher.mock.calls[0][1]?.body).toBeUndefined();
	expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({ 'Add-Padding': 'true' });
});
it('ignores padded zero-count matches', async () => {
	const password = 'Another-test-password!';
	const hash = createHash('sha1').update(password).digest('hex').toUpperCase();
	const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(`${hash.slice(5)}:0`));
	expect(await compromisedPassword(password, fetcher)).toBe(false);
});
it('fails closed on malformed or unavailable screening', async () => {
	await expect(
		compromisedPassword('test', vi.fn<typeof fetch>().mockResolvedValue(new Response('invalid')))
	).rejects.toThrow('temporarily unavailable');
	await expect(
		compromisedPassword('test', vi.fn<typeof fetch>().mockRejectedValue(new Error('offline')))
	).rejects.toThrow('temporarily unavailable');
});
