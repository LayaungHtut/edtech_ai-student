import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { env } from 'node:process';
import { error } from '@sveltejs/kit';

let connection: ReturnType<typeof drizzle> | undefined;
export const databaseConfigured = () => Boolean(env.DATABASE_URL);
export function db() {
	if (!env.DATABASE_URL)
		error(503, 'Learning services are not connected yet. Please try again later.');
	if (!connection) {
		neonConfig.webSocketConstructor = WebSocket;
		connection = drizzle(
			new Pool({ connectionString: env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10000 })
		);
	}
	return connection;
}
