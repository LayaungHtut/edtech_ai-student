import { defineConfig } from '@playwright/test';

export default defineConfig({
	use: { baseURL: 'http://127.0.0.1:4173' },
	webServer: {
		command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1',
		port: 4173,
		env: { DATABASE_URL: '' },
		reuseExistingServer: false
	},
	testMatch: '**/*.e2e.{ts,js}'
});
