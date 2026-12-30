<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let current = $state(0);
	let answers = $state<Record<string, string>>({});
	let remaining = $state<number | null>(null);
	let saving = $state(false);
	let submitting = $state(false);
	let confirmation = $state(false);
	let message = $state('');
	let saved = $state(true);
	let queue: Promise<void> = Promise.resolve();
	let revision = 0;
	let question = $derived(data.attempt.questions[current]);
	let answered = $derived(Object.keys(answers).length);
	onMount(() => {
		answers = Object.fromEntries(
			data.attempt.answers.filter((a) => a.optionId).map((a) => [a.questionId, a.optionId])
		);
		const base = performance.now();
		const server = new Date(data.attempt.serverNow).getTime();
		let expired = false;
		const tick = () => {
			if (!data.attempt.endsAt) return;
			remaining = Math.max(
				0,
				Math.ceil(
					(new Date(data.attempt.endsAt).getTime() - server - (performance.now() - base)) / 1000
				)
			);
			if (!remaining && !expired && data.attempt.status === 'in_progress') {
				expired = true;
				void submit();
			}
		};
		tick();
		const timer = setInterval(tick, 1000);
		return () => clearInterval(timer);
	});
	function payload() {
		return {
			answers: Object.entries(answers).map(([questionId, optionId]) => ({ questionId, optionId }))
		};
	}
	async function send(operation: string, body: ReturnType<typeof payload>) {
		const response = await fetch(`/api/attempts/${data.attempt.id}/${operation}`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(15000)
		});
		if (!response.ok) {
			const result: unknown = await response.json();
			let detail = 'Unable to save your work.';
			if (
				result &&
				typeof result === 'object' &&
				'error' in result &&
				result.error &&
				typeof result.error === 'object' &&
				'message' in result.error &&
				typeof result.error.message === 'string'
			)
				detail = result.error.message;
			throw new Error(detail);
		}
	}
	function save() {
		saved = false;
		saving = true;
		const snapshot = payload();
		const version = ++revision;
		queue = queue
			.then(async () => {
				try {
					await send('save', snapshot);
					if (version === revision) {
						message = '';
						saved = true;
					}
				} catch (error) {
					if (version !== revision) return;
					saved = false;
					message =
						error instanceof Error
							? error.message
							: 'Connection interrupted. Your answers are still on this page. Retry before leaving.';
				}
			})
			.finally(() => {
				if (version === revision) saving = false;
			});
	}
	async function submit() {
		if (submitting) return;
		submitting = true;
		confirmation = false;
		await queue;
		try {
			await send('submit', payload());
			await invalidateAll();
			message = '';
		} catch (error) {
			message = error instanceof Error ? error.message : 'Submission failed. Please retry.';
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:window
	onbeforeunload={(event: BeforeUnloadEvent) => {
		if (!saved && data.attempt.status === 'in_progress') event.preventDefault();
	}}
/>

<svelte:head><title>{data.attempt.title} · Learnwise</title></svelte:head>
<div class="page-heading">
	<div>
		<p class="eyebrow">SHOW WHAT YOU UNDERSTAND</p>
		<h1>{data.attempt.title}</h1>
		<p>Take it one question at a time.</p>
	</div>
</div>
{#if data.attempt.status !== 'in_progress'}<section class="card">
		<h2>Your assessment is complete.</h2>
		<p class="timer">{data.attempt.score ?? '—'}%</p>
		<p>
			Your answers have been scored and saved. This assessment score is separate from mastery and
			retention.
		</p>
		<div class="actions-row">
			<a class="button" href={resolve('/curriculum')}>Continue learning</a><a
				class="text-link"
				href={resolve('/[module]', { module: 'analytics' })}
			>
				See my progress
			</a>
		</div>
	</section>{:else}<div class="assessment-layout">
		<section class="card">
			{#if question}<p class="eyebrow">QUESTION {current + 1} OF {data.attempt.questions.length}</p>
				<h2 class="prose-text">{question.prompt}</h2>
				<fieldset disabled={submitting || remaining === 0} class="question-options">
					<legend class="help-text">
						Choose one answer
					</legend>{#each question.options as option (option)}<label>
							<input
								type="radio"
								name={question.id}
								value={option.id}
								checked={answers[question.id] === option.id}
								onchange={() => {
									answers[question.id] = option.id;
									save();
								}}
							/><span>{option.label}. {option.text}</span>
						</label>{/each}
				</fieldset>
				<div class="actions-row">
					<button class="button secondary" disabled={current === 0} onclick={() => current--}>
						Previous
					</button><button
						class="button secondary"
						disabled={current === data.attempt.questions.length - 1}
						onclick={() => current++}
					>
						Next
					</button>
				</div>{/if}
			<div aria-live="polite" class="help-text" style="margin-top:20px">
				{saving
					? 'Saving your answers…'
					: saved
						? 'All changes saved.'
						: 'Changes are not saved. Keep this page open.'}
			</div>
			{#if message}<div class="form-error" role="alert">
					{message}<button class="quiet-button" onclick={save} disabled={saving || remaining === 0}>
						Retry saving
					</button>
				</div>{/if}
		</section>
		<section class="card">
			<h2>Your progress</h2>
			<p class="timer">
				{remaining === null
					? 'Untimed'
					: `${Math.floor(remaining / 60)
							.toString()
							.padStart(2, '0')}:${(remaining % 60).toString().padStart(2, '0')}`}
			</p>
			<p class="help-text">
				{answered} of {data.attempt.questions.length} answered. The server enforces the deadline.
			</p>
			<div class="question-nav" aria-label="Question navigation">
				{#each data.attempt.questions as item, index (item)}<button
						class={{ answered: Boolean(answers[item.id]) }}
						aria-current={current === index}
						aria-label={`Question ${index + 1}, ${answers[item.id] ? 'answered' : 'unanswered'}`}
						onclick={() => (current = index)}
					>
						{index + 1}{answers[item.id] ? '✓' : ''}
					</button>{/each}
			</div>
			<div class="actions-row">
				<button class="button" disabled={submitting} onclick={() => (confirmation = true)}>
					{submitting ? 'Submitting…' : 'Submit assessment'}
				</button>
			</div>
			{#if confirmation}<div class="notice" style="margin-top:20px">
					<div>
						<h3>Ready to submit?</h3>
						<p>
							{data.attempt.questions.length - answered} questions are unanswered. You cannot change answers
							after submission.
						</p>
						<div class="actions-row">
							<button class="button" onclick={submit}>Confirm submission</button><button
								class="quiet-button"
								onclick={() => (confirmation = false)}
							>
								Keep working
							</button>
						</div>
					</div>
				</div>{/if}
			<p class="help-text" style="margin-top:20px">
				If time ends while you are offline, only answers already saved on the server can be scored.
			</p>
		</section>
	</div>{/if}
