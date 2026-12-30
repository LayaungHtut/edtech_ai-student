<script lang="ts">
	import { onMount } from 'svelte';
	let {
		rows,
		label = 'Demonstrated mastery'
	}: { rows: { name: string; value: number }[]; label?: string } = $props();
	let container: HTMLDivElement;
	onMount(() => {
		let disposed = false;
		let cleanup = () => {};
		void import('#lib/charts.ts')
			.then((echarts) => {
				if (disposed) return;
				const chart = echarts.init(container, undefined, { renderer: 'svg' });
				chart.setOption({
					animation: false,
					aria: { enabled: true },
					grid: { left: 40, right: 20, bottom: 90, top: 20 },
					xAxis: {
						type: 'category',
						data: rows.map((r) => r.name),
						axisLabel: { rotate: 25, width: 100, overflow: 'truncate' }
					},
					yAxis: { type: 'value', min: 0, max: 100, name: '%' },
					series: [
						{
							type: 'bar',
							name: label,
							data: rows.map((r) => r.value),
							itemStyle: { color: '#8174dc', borderRadius: [6, 6, 0, 0] },
							barMaxWidth: 45
						}
					]
				});
				const observer = new ResizeObserver(() => chart.resize());
				observer.observe(container);
				cleanup = () => {
					observer.disconnect();
					chart.dispose();
				};
			})
			.catch(() => {});
		return () => {
			disposed = true;
			cleanup();
		};
	});
</script>

<div class="chart" bind:this={container} role="img" aria-label={label}></div>
<div class="table-scroll">
	<table class="data-table">
		<caption>{label}: accessible data table</caption><thead>
			<tr><th scope="col">Concept or assessment</th><th scope="col">Score</th></tr>
		</thead><tbody>
			{#each rows as row (row)}<tr><th scope="row">{row.name}</th><td>{row.value}%</td></tr>{/each}
		</tbody>
	</table>
</div>
