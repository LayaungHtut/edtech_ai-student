import { createHash } from 'node:crypto';

export class PasswordScreeningUnavailable extends Error {
	constructor() {
		super('Password safety checks are temporarily unavailable. Please try again later.');
	}
}

export async function screenNewPassword(
	password: string
): Promise<{ status: 400 | 503; message: string } | null> {
	try {
		return (await compromisedPassword(password))
			? {
					status: 400,
					message: 'This password has appeared in a data breach. Choose a different password.'
				}
			: null;
	} catch {
		return {
			status: 503,
			message: 'Password safety checks are temporarily unavailable. Please try again later.'
		};
	}
}

// Pwned Passwords k-anonymity API: only five hash characters leave the server.
// Neither the password, complete hash, student identity nor email is transmitted.
export async function compromisedPassword(password: string, fetcher: typeof fetch = fetch) {
	const digest = createHash('sha1').update(password).digest('hex').toUpperCase();
	try {
		const response = await fetcher(`https://api.pwnedpasswords.com/range/${digest.slice(0, 5)}`, {
			headers: { 'Add-Padding': 'true', 'User-Agent': 'Learnwise-Student-Password-Screening' },
			redirect: 'error',
			signal: AbortSignal.timeout(5000)
		});
		if (!response.ok || !response.body) throw new PasswordScreeningUnavailable();
		const reader = response.body.getReader();
		const chunks: Uint8Array[] = [];
		let size = 0;
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.length;
			if (size > 1048576) {
				await reader.cancel();
				throw new PasswordScreeningUnavailable();
			}
			chunks.push(value);
		}
		const lines = Buffer.concat(chunks).toString('utf8').trim().split(/\r?\n/);
		if (!lines.length || lines.some((line) => !/^[A-F0-9]{35}:\d+$/.test(line)))
			throw new PasswordScreeningUnavailable();
		return lines.some((line) => {
			const [suffix, count] = line.split(':');
			return suffix === digest.slice(5) && Number(count) > 0;
		});
	} catch {
		throw new PasswordScreeningUnavailable();
	}
}
