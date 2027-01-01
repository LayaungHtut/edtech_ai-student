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
		{#if data.attempt.chapterContext}
			{@const ctx = data.attempt.chapterContext}
			<div class="notice" style="margin-top:16px" role="status">
				<div>
					<strong>
						{ctx.stage === 'foundation' ? 'Foundation test' : 'Maze'} · {ctx.chapterTitle}
					</strong>
					<p>
						{#if ctx.stage === 'foundation'}
							{ctx.passed
								? `You met the ${ctx.passThresholdPct}% pass mark. ${ctx.mazeReason}`
								: `Pass mark is ${ctx.passThresholdPct}%. Review the explanations below, then retry when ready.`}
						{:else}
							Maze attempt complete. Review the step-by-step solutions below to sharpen your
							reasoning.
						{/if}
					</p>
				</div>
			</div>
		{/if}
		<div class="actions-row">
			{#if data.attempt.chapterContext}<a
					class="button"
					href={resolve('/chapters/[id]', { id: data.attempt.chapterContext.chapterId })}
				>
					{data.attempt.chapterContext.stage === 'foundation' &&
					data.attempt.chapterContext.mazeUnlocked
						? 'Return to chapter & unlock Maze'
						: 'Return to chapter'}
				</a>{:else}<a class="button" href={resolve('/curriculum')}>Continue learning</a>{/if}<a
				class="text-link"
				href={resolve('/[module]', { module: 'analytics' })}
			>
				See my progress
			</a>
		</div>
	</section>
	{#if data.attempt.feedbackPolicy?.unavailableReason}<div class="notice" role="status">
			<div>
				<strong>Feedback release policy</strong>
				<p>{data.attempt.feedbackPolicy.unavailableReason}</p>
			</div>
		</div>{/if}
	{#if data.attempt.feedback.length}<section class="card">
			<h2>Question review</h2>
			<p class="help-text">
				Compare your answer with the reasoning steps below. A single missed question is a clue for
				what to check next, not a fixed label.
			</p>
			<div class="feedback-list">
				{#each data.attempt.feedback as item, index (item.questionId)}<article
						class="feedback-item"
					>
						<div class="section-heading">
							<h3>Question {index + 1}</h3>
							{#if item.isCorrect !== null}<span class="status-tag">
									{item.isCorrect ? 'Correct' : 'Review needed'}
								</span>{/if}
						</div>
						<p class="prose-text" style="margin-top:8px">{item.prompt}</p>
						<p class="help-text" style="margin-top:10px">
							<strong>Your answer:</strong>
							{item.selectedLabel ? `${item.selectedLabel}. ${item.selectedText}` : 'No answer selected'}
						</p>
						{#if item.correctOption}<p class="help-text">
								<strong>Correct answer:</strong>
								{item.correctOption.label}. {item.correctOption.text}
							</p>{/if}
						{#if item.errorExplanation}<div class="notice" style="margin-top:10px;margin-bottom:0">
								<div>
									<strong>Why to check this</strong>
									<p>{item.errorExplanation}</p>
								</div>
							</div>{/if}
						{#if item.workedSolution}<div style="margin-top:12px">
								<strong style="font-size:12px;color:#4d5066">Worked solution</strong>
								<p class="prose-text" style="margin-top:4px">{item.workedSolution}</p>
							</div>{/if}
					</article>{/each}
			</div>
		</section>{/if}{:else}<div class="assessment-layout">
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
