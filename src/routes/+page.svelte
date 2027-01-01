<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PathnameWithSearchOrHash } from '$app/types';
	import Icon from '#lib/components/Icon.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { dateLabel, statusLabel } from '#lib/ui.ts';
	import { learningPath } from '#lib/learning-path.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	let mastered = $derived(data.records?.mastery.filter((m) => m.state === 'mastered').length ?? 0);
	let review = $derived(data.records?.retention.find((r) => r.status !== 'paused'));
	let grades = $derived(learningPath(data.concepts));
</script>

<svelte:head><title>My learning · Learnwise</title></svelte:head>
<div class="page-heading">
	<div>
		<p class="eyebrow">A NEW STEP FORWARD</p>
		<h1>
			{data.student
				? `Welcome back, ${data.student.displayName}.`
				: 'Make room for a little discovery.'}
		</h1>
		<p>Your space to understand more, build confidence, and keep growing.</p>
	</div>
	<span class="soft-tag"><Icon name="spark" size={16} /> Your pace. Your progress.</span>
</div>
{#if !data.configured}<div class="notice" role="status">
		<Icon name="clock" />
		<div>
			<strong>Your learning space is getting ready</strong>
			<p>
				Account and curriculum services are not connected yet. Your lessons and progress will appear
				here when they are available.
			</p>
		</div>
	</div>{/if}
{#if data.student}
	<section class="card">
		<p class="eyebrow">YOUR LEARNING PATH</p>
		<h2>Choose your grade</h2>
		<p class="help-text">Grade → Subject → Chapter → Learn → Foundation test → Maze</p>
		<div class="concept-grid">
			{#each grades as grade (grade.id)}
				<a
					class="concept-card"
					href={resolve(`/curriculum?level=${grade.id}` as PathnameWithSearchOrHash)}
				>
					<Icon name="book" />
					<h3>{grade.name}</h3>
					<p>{grade.subjects.length} subjects available</p>
					<span class="text-link">Choose a subject →</span>
				</a>
			{/each}
		</div>
		{#if !grades.length}<EmptyState
				title="Your grades will appear here"
				description="Your teacher needs to enroll you and publish the curriculum before you can start."
			/>{/if}
	</section>
{:else}
	<section class="hero-card">
		<div class="hero-copy">
			<span class="pill">YOUR NEXT STEP</span>
			<h2>
				{!data.student
					? 'Big ideas start with'
					: review
						? 'Make what you learned'
						: 'Follow your curiosity.'}<br />{!data.student
					? 'a small first step.'
					: review
						? 'stay with you.'
						: 'Build your understanding.'}
			</h2>
			<p>
				{!data.student
					? 'Explore your curriculum, find the connections, and turn practice into lasting understanding.'
					: review
						? `Your next scheduled review is ${review.name}, on ${dateLabel(review.nextReviewAt)}.`
						: 'Open your curriculum to choose a concept, explore its prerequisites, and learn in a way that works for you.'}
			</p>
			<a
				class="button hero-button"
				href={resolve(
					(!data.student
						? '/login'
						: review
							? '/retention'
							: '/curriculum') as PathnameWithSearchOrHash
				)}
			>
				{!data.student
					? 'Start your learning journey'
					: review
						? 'View my reviews'
						: 'Explore my curriculum'}<Icon name="arrow" size={18} />
			</a><span class="hero-caption">Small steps. Deeper understanding.</span>
		</div>
		<div class="learning-orbit" aria-hidden="true">
			<div class="orbit-ring ring-one"></div>
			<div class="orbit-ring ring-two"></div>
			<div class="orbit-center"><Icon name="book" size={52} /><span>Make it click.</span></div>
			<span class="orbit-node node-one"><Icon name="spark" />Understand</span><span
				class="orbit-node node-two"
			>
				<Icon name="check" />Practice
			</span><span class="orbit-node node-three"><Icon name="clock" />Remember</span><span
				class="orbit-star"
			>
				✧
			</span>
		</div>
	</section>
{/if}
<div class="stat-grid">
	{#each [{ label: 'Concepts mastered', value: data.records ? mastered : '—', note: 'Demonstrated understanding', icon: 'spark' }, { label: 'Available concepts', value: data.student ? data.concepts.length : '—', note: 'Your learning path', icon: 'book' }, { label: 'Active mistakes', value: data.records ? data.records.mistakes.length : '—', note: 'Opportunities to grow', icon: 'map' }, { label: 'Scheduled reviews', value: data.records ? data.records.retention.filter((r) => r.status !== 'paused').length : '—', note: 'Keep knowledge fresh', icon: 'clock' }] as stat (stat)}<div
			class="stat-card"
		>
			<span class="stat-icon"><Icon name={stat.icon} /></span>
			<div>
				<span class="stat-label">{stat.label}</span><strong class="stat-number">
					{stat.value}
				</strong><small>{stat.note}</small>
			</div>
		</div>{/each}
</div>
<div class="dashboard-grid">
	<section class="card">
		<div class="section-heading">
			<div>
				<h2>Continue exploring</h2>
				<p>A little understanding goes a long way.</p>
			</div>
			<a class="text-link" href={resolve('/curriculum')}>
				View curriculum <Icon name="arrow" size={16} />
			</a>
		</div>
		{#if data.concepts.length}<div>
				{#each data.concepts.slice(0, 3) as concept (concept)}<a
						class="learning-row"
						href={resolve(`/concepts/${concept.id}` as PathnameWithSearchOrHash)}
					>
						<span class="subject-icon"><Icon name="book" /></span>
						<div>
							<small>{concept.subject} · {concept.chapter}</small>
							<h3>{concept.name}</h3>
							<span class="status-tag">{statusLabel(concept.state)}</span>
						</div>
						<Icon name="arrow" />
					</a>{/each}
			</div>{:else}<EmptyState
				title={data.student
					? 'Your next chapter is on its way'
					: 'Your curriculum, all in one place'}
				description={data.student
					? 'Your assigned, published concepts will appear here. Ask your teacher about classroom enrollment.'
					: 'Sign in to see the subjects and concepts assigned to you.'}
			/>{/if}
	</section>
	<section class="card">
		<div class="section-heading">
			<div>
				<h2>Keep it fresh</h2>
				<p>Understanding today. Remembering tomorrow.</p>
			</div>
			<Icon name="clock" />
		</div>
		{#if review}<div class="review-content">
				<span class="soft-tag">Scheduled review</span>
				<h3>{review.name}</h3>
				<p>{dateLabel(review.nextReviewAt)}</p>
				<a class="button secondary" href={resolve('/[module]', { module: 'retention' })}>
					View review plan <Icon name="arrow" size={16} />
				</a>
			</div>{:else}<EmptyState
				title="A place for lasting knowledge"
				description="Your scheduled reviews will appear here as you build learning evidence."
				icon="clock"
			/>{/if}
	</section>
</div>
<section class="card">
	<div class="section-heading">
		<div>
			<h2>Learn it your way</h2>
			<p>Different perspectives. The same moment of understanding.</p>
		</div>
		<span class="soft-tag">5 ways to explore</span>
	</div>
	<div class="mode-preview">
		{#each [{ label: 'See it', text: 'Visuals & connections', icon: 'map' }, { label: 'Connect it', text: 'Real-life examples', icon: 'home' }, { label: 'Build it', text: 'Step-by-step reasoning', icon: 'check' }, { label: 'Discover why', text: 'Derivations & principles', icon: 'spark' }, { label: 'Try it out', text: 'Worked examples', icon: 'book' }] as mode (mode)}<a
				href={resolve('/curriculum')}
			>
				<span class="mode-icon"><Icon name={mode.icon} size={23} /></span>
				<h3>{mode.label}</h3>
				<p>{mode.text}</p>
			</a>{/each}
	</div>
</section>
<div class="dashboard-grid">
	<section class="card">
		<div class="section-heading">
			<h2>Recent learning activity</h2>
			<a class="text-link" href={resolve('/[module]', { module: 'history' })}>
				View history <Icon name="arrow" size={16} />
			</a>
		</div>
		{#if data.records?.activity.length}<ul class="record-list">
				{#each data.records.activity.slice(0, 4) as event (event)}<li>
						<span>{event.type.replaceAll('_', ' ')}</span><small>
							{dateLabel(event.occurredAt)}
						</small>
					</li>{/each}
			</ul>{:else}<EmptyState
				title="Your journey starts here"
				description="Lessons, practice, and reviews will come together in your learning history."
				icon="history"
			/>{/if}
	</section>
	<section class="card">
		<div class="section-heading">
			<h2>Upcoming assessments</h2>
			<a class="text-link" href={resolve('/assessments')}>
				View all <Icon name="arrow" size={16} />
			</a>
		</div>
		{#if data.assignments.length}<ul class="record-list">
				{#each data.assignments.slice(0, 4) as assessment (assessment)}<li>
						<a href={resolve('/assessments')}>{assessment.title}</a><small>
							{assessment.dueAt ? dateLabel(assessment.dueAt) : 'No deadline'}
						</small>
					</li>{/each}
			</ul>{:else}<EmptyState
				title="Room to explore"
				description="Your teacher’s assigned assessments will appear here."
				icon="check"
			/>{/if}
	</section>
</div>
