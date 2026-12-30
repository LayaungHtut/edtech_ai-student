import { expect, it } from 'vitest';
import { allowRequest } from './rate-limit';
it('limits requests within a window and permits a new window', () => {
	expect(allowRequest('test', 2, 0)).toBe(true);
	expect(allowRequest('test', 2, 1)).toBe(true);
	expect(allowRequest('test', 2, 2)).toBe(false);
	expect(allowRequest('test', 2, 60000)).toBe(true);
});
