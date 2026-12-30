import { describe, expect, it } from 'vitest';
import { hashPassword, newToken, tokenHash, verifyPassword } from './password';
describe('canonical password interoperability', () => {
	it('round-trips the documented scrypt encoding and rejects wrong passwords', async () => {
		const encoded = await hashPassword('A-long-example-password-128!');
		expect(encoded).toMatch(/^scrypt\$16384\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
		expect(await verifyPassword('A-long-example-password-128!', encoded)).toBe(true);
		expect(await verifyPassword('wrong', encoded)).toBe(false);
	});
	it('rejects malformed encodings without accepting alternate parameters', async () => {
		expect(await verifyPassword('password', 'scrypt$2$8$1$00$00')).toBe(false);
		expect(await verifyPassword('password', 'invalid')).toBe(false);
	});
	it('produces separate opaque tokens and stable storage hashes', () => {
		const token = newToken();
		expect(token).toHaveLength(43);
		expect(newToken()).not.toBe(token);
		expect(tokenHash(token)).toHaveLength(64);
		expect(tokenHash(token)).toBe(tokenHash(token));
	});
});
