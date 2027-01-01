<script lang="ts">
	let { name, size = 20 }: { name: string; size?: number } = $props();
	const paths: Record<string, string> = {
		home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
		book: 'M12 5v16M3 3c4 0 6 0 9 2 3-2 5-2 9-2v16c-4 0-6 0-9 2-3-2-5-2-9-2Z',
		check: 'M8 3h8v4H8zM6 5H4v16h16V5h-2M8 13l3 3 5-6',
		spark: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z',
		map: 'M9 4 3 7v14l6-3 6 3 6-3V4l-6 3ZM9 4v14M15 7v14',
		clock: 'M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
		chart: 'M4 3v18h17M8 17v-5M13 17V7M18 17v-8',
		history: 'M3 4v5h5M3 9a9 9 0 1 1 0 6M12 7v5l4 2',
		people:
			'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M21 21v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 3a4 4 0 0 1 0 8',
		bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
		arrow: 'M5 12h14m-5-5 5 5-5 5',
		menu: 'M4 6h16M4 12h16M4 18h16',
		grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
		close: 'M6 6l12 12M18 6 6 18',
		branch: 'M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 9a9 9 0 0 1-9 9'
	};
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.7"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path d={paths[name] ?? paths.spark} />
</svg>
