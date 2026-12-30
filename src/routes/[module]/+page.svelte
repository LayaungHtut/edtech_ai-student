<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PathnameWithSearchOrHash } from '$app/types';
	import { enhance } from '$app/forms';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import ProgressChart from '#lib/components/ProgressChart.svelte';
	import { dateLabel, statusLabel } from '#lib/ui.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const subtitles: Record<string, string> = {
		practice: 'Build understanding. Then try it independently.',
		mistakes: 'Every mistake is a useful clue, never a label.',
		retention: 'What you understand now and what you remember later are different.',
		analytics: 'See what your learning evidence shows.',
		history: 'Your learning journey, one step at a time.',
		classrooms: 'Your teachers, subjects, and shared learning spaces.',
		notifications: 'Stay connected to your learning.'
	};
</script>

<svelte:head><title>{data.title} · Learnwise</title></svelte:head>
<div class="page-heading">
	<div>
		<p class="eyebrow">YOUR LEARNING JOURNEY</p>
		<h1>{data.title}</h1>
		<p>{subtitles[data.module]}</p>
	</div>
</div>
{#if !data.student}<section class="card">
		<EmptyState
			title="A space that’s personal to you"
			description="Sign in to see your own learning records and classroom activity."
			href="/login"
			action="Sign in"
		/>
	</section>{:else if data.records}
	{#if data.module === 'analytics'}<section class="card">
			<h2>Mastery by concept</h2>
			<p class="help-text">
				Recorded mastery reflects evaluated evidence. Reading a lesson or agreeing with an AI tutor
				does not establish mastery.
			</p>
			{#if data.records.mastery.length}{#key data.records.mastery}<ProgressChart
						rows={data.records.mastery.map((m) => ({ name: m.name, value: Number(m.score) }))}
					/>{/key}{:else}<EmptyState
					title="Let your learning tell the story"
					description="Your evaluated concept records will appear here."
					icon="chart"
				/>{/if}
		</section>
		<section class="card">
			<h2>Assessment performance</h2>
			{#if data.records.results.some((r) => r.score !== null)}<ProgressChart
					label="Assessment scores"
					rows={data.records.results
						.filter((r) => r.score !== null)
						.map((r) => ({ name: r.title, value: Number(r.score) }))}
				/>{:else}<EmptyState
					title="No results yet"
					description="Your completed assessment scores will appear here."
					icon="check"
				/>{/if}
		</section>
	{:else if data.module === 'mistakes'}<div class="notice">
			These are recorded learning signals. A wrong answer may suggest a gap; it does not prove a
			misconception. Resolution needs repeated independent evidence and a later retention check.
		</div>
		{#if data.records.mistakes.length}<div class="concept-grid">
				{#each data.records.mistakes as mistake (mistake)}<section class="concept-card">
						<span class="status-tag">
							Active · {mistake.aiAssisted ? 'AI-assisted hypothesis' : 'Recorded evidence'}
						</span>
						<h2>{mistake.name}</h2>
						<p>{mistake.summary}</p>
						<small>Recorded {dateLabel(mistake.createdAt)}</small>
						<div class="actions-row">
							<a
								class="text-link"
								href={resolve(`/concepts/${mistake.conceptId}` as PathnameWithSearchOrHash)}
							>
								Review concept & prerequisites →
							</a>
						</div>
					</section>{/each}
			</div>{:else}<section class="card">
				<EmptyState
					title="No active mistakes recorded"
					description="When your learning records identify an area to revisit, you’ll find it here."
					icon="map"
				/>
			</section>{/if}
	{:else if data.module === 'retention'}<div class="notice">
			Reviews below use your shared learning schedule. A predictive forgetting curve is not
			available yet; no estimated decay is presented as measured knowledge.
		</div>
		<section class="card">
			<h2>Your review plan</h2>
			{#if data.records.retention.length}<ul class="record-list">
					{#each data.records.retention as review (review)}<li>
							<div>
								<a
									class="text-link"
									href={resolve(`/concepts/${review.conceptId}` as PathnameWithSearchOrHash)}
								>
									{review.name}
								</a>
								<p class="help-text">
									{review.status} · Scheduled {dateLabel(review.nextReviewAt)}
								</p>
								<small>
									{review.lastReviewedAt
										? `Last reviewed ${dateLabel(review.lastReviewedAt)}`
										: 'No retention review recorded yet'}
								</small>
							</div>
							<a class="button secondary" href={resolve('/assessments')}>Assigned reviews</a>
						</li>{/each}
				</ul>{:else}<EmptyState
					title="Build knowledge that stays"
					description="Your scheduled retention checks will appear here when the learning engine assigns them."
					icon="clock"
				/>{/if}
		</section>
		<section class="card">
			<h2>Current understanding</h2>
			<ul class="record-list">
				{#each data.records.mastery as record (record)}<li>
						<span>{record.name}</span><span class="status-tag">{statusLabel(record.state)}</span>
					</li>{/each}
			</ul>
		</section>
	{:else if data.module === 'history'}<section class="card">
			<h2>Latest 100 learning events</h2>
			{#if data.records.activity.length}<ol class="record-list">
					{#each data.records.activity as event (event)}<li>
							<span>
								{event.type.replaceAll('_', ' ')}{#if event.conceptId}
									· <a
										class="text-link"
										href={resolve(`/concepts/${event.conceptId}` as PathnameWithSearchOrHash)}
									>
										Open concept
									</a>{/if}
							</span><time datetime={new Date(event.occurredAt).toISOString()}>
								{dateLabel(event.occurredAt)}
							</time>
						</li>{/each}
				</ol>{:else}<EmptyState
					title="Your first step belongs here"
					description="Open a lesson or complete an assessment to start building your learning history."
					icon="history"
				/>{/if}
		</section>
	{:else if data.module === 'classrooms'}{#if data.classrooms.length}<div class="concept-grid">
				{#each data.classrooms as room (room)}<section class="concept-card">
						<span class="status-tag">Enrolled</span>
						<h2>{room.name}</h2>
						<p>{room.term ?? 'Current learning term'}</p>
						<a class="text-link" href={resolve('/curriculum')}>Explore assigned curriculum →</a>
					</section>{/each}
			</div>{:else}<section class="card">
				<EmptyState
					title="A learning community awaits"
					description="Ask your school to enroll you in a classroom. Active enrollments appear here."
					icon="people"
				/>
			</section>{/if}
	{:else if data.module === 'notifications'}{#if form?.message}<p class="notice" role="status">
				{form.message}
			</p>{/if}
		<section class="card">
			{#if data.records.notifications.length}<ul class="record-list">
					{#each data.records.notifications as notification (notification)}<li>
							<div>
								<h3>{notification.title}</h3>
								<p>{notification.body}</p>
								<small>
									{dateLabel(notification.createdAt)} · {notification.isRead ? 'Read' : 'Unread'}
								</small>
							</div>
							{#if !notification.isRead}<form method="POST" action="?/read" {@attach enhance()}>
									<input type="hidden" name="id" value={notification.id} /><button
										class="button secondary"
									>
										Mark as read
									</button>
								</form>{/if}
						</li>{/each}
				</ul>{:else}<EmptyState
					title="You’re all caught up"
					description="Teacher feedback, announcements, and learning reminders will appear here."
					icon="bell"
				/>{/if}
		</section>
	{:else if data.module === 'practice'}<section class="card">
			<h2>Independent practice</h2>
			<p class="help-text">
				Start an assigned practice check to demonstrate understanding without extensive assistance.
				Unseen-question verification is not available until the shared question-provenance contract
				is complete.
			</p>
			<ul class="record-list">
				{#each data.assignments.filter((a) => a.type === 'practice_check') as assignment (assignment)}<li>
						<span>{assignment.title}</span><a
							class="button secondary"
							href={resolve('/assessments')}
						>
							Open assignment
						</a>
					</li>{/each}
			</ul>
			{#if !data.assignments.some((a) => a.type === 'practice_check')}<EmptyState
					title="No practice checks assigned yet"
					description="You can explore worked examples in your curriculum while waiting for a practice assignment."
					href="/curriculum"
					action="Explore curriculum"
					icon="spark"
				/>{/if}
		</section>
		<section class="card">
			<h2>More ways to test your thinking</h2>
			<div class="mode-preview">
				{#each ['Explain to AI', 'Derivation', 'Unseen quizzes', 'Teach Back'] as mode (mode)}<div>
						<h3>{mode}</h3>
						<p class="help-text">Not available yet</p>
					</div>{/each}
			</div>
			<p class="help-text" style="margin-top:24px">
				These practice modes require shared evidence rules and teacher controls before they can
				record your progress.
			</p>
		</section>{/if}{/if}
