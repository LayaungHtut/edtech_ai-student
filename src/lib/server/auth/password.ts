import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';

function derive(password: string, salt: Buffer): Promise<Buffer> {
	return new Promise((resolve, reject) =>
		scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (error, result) =>
			error ? reject(error) : resolve(result)
		)
	);
}
export async function hashPassword(password: string) {
	const salt = randomBytes(16);
	return `scrypt$16384$8$1$${salt.toString('hex')}$${(await derive(password, salt)).toString('hex')}`;
}
export async function verifyPassword(password: string, stored: string) {
	const match = /^scrypt\$16384\$8\$1\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(stored);
	if (!match || password.length > 256) return false;
	return timingSafeEqual(
		await derive(password, Buffer.from(match[1], 'hex')),
		Buffer.from(match[2], 'hex')
	);
}
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');
