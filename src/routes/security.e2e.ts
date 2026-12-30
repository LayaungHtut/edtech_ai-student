import { expect, test } from '@playwright/test';
test('signed-out pages do not fabricate student records', async ({ page }) => {
	await page.goto('/');
	await expect(
		page.getByRole('heading', { name: 'Make room for a little discovery.' })
	).toBeVisible();
	await expect(
		page.getByText('Account and curriculum services are not connected yet.')
	).toBeVisible();
	await page.getByRole('link', { name: 'Explore curriculum', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Your curriculum is waiting' })).toBeVisible();
});
test('private account routes require login', async ({ page }) => {
	await page.goto('/profile');
	await expect(page).toHaveURL(/\/login$/);
});
test('unknown learning modules return 404', async ({ request }) => {
	const response = await request.get('/unknown-module');
	expect(response.status()).toBe(404);
});
test('API rejects an unauthenticated student and cross-origin writes', async ({
	request,
	baseURL
}) => {
	const url = '/api/attempts/00000000-0000-4000-8000-000000000000/submit';
	const own = await request.post(url, { headers: { origin: baseURL! }, data: { answers: [] } });
	expect(own.status()).toBe(401);
	const foreign = await request.post(url, {
		headers: { origin: 'https://untrusted.example' },
		data: { answers: [] }
	});
	expect(foreign.status()).toBe(403);
});
test('response headers prevent shared caching and framing', async ({ request }) => {
	const response = await request.get('/');
	expect(response.headers()['cache-control']).toContain('no-store');
	expect(response.headers()['x-frame-options']).toBe('DENY');
	expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
});
test('mobile navigation is usable without horizontal overflow', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await page.getByRole('button', { name: 'Toggle navigation' }).click();
	await page.getByRole('link', { name: 'Memory & review', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Memory & review', exact: true })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
