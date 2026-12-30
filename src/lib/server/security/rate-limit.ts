// Supplemental per-process limit. Production must also enforce an edge/IP limit.
const windows = new Map<string, { count: number; reset: number }>();
export function allowRequest(key: string, limit = 10, now = Date.now()) {
	for (const [key, window] of windows) if (window.reset <= now) windows.delete(key);
	let window = windows.get(key);
	if (!window) {
		if (windows.size >= 10000) return false;
		window = { count: 0, reset: now + 60000 };
		windows.set(key, window);
	}
	return ++window.count <= limit;
}
