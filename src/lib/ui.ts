export const navigation = [
	{ href: '/', label: 'My learning', icon: 'home' },
	{ href: '/curriculum', label: 'Explore curriculum', icon: 'book' },
	{ href: '/assessments', label: 'Assessments', icon: 'check' },
	{ href: '/practice', label: 'Practice studio', icon: 'spark' },
	{ href: '/mistakes', label: 'My mistakes map', icon: 'map' },
	{ href: '/retention', label: 'Memory & review', icon: 'clock' },
	{ href: '/analytics', label: 'My progress', icon: 'chart' },
	{ href: '/history', label: 'Learning history', icon: 'history' },
	{ href: '/classrooms', label: 'My classrooms', icon: 'people' }
];
export const modes = [
	{ id: 'visuals', label: 'Visuals', icon: 'map' },
	{ id: 'real_life_examples', label: 'Real-life examples', icon: 'home' },
	{ id: 'step_by_step', label: 'Step by step', icon: 'check' },
	{ id: 'derivation', label: 'Derivation', icon: 'spark' },
	{ id: 'example_problems', label: 'Worked examples', icon: 'book' }
] as const;
export const statusLabel = (state: string | null) =>
	({
		not_started: 'Not started',
		struggling: 'Needs review',
		developing: 'Learning',
		proficient: 'Learning',
		mastered: 'Mastered',
		decaying: 'At risk of being forgotten'
	})[state ?? 'not_started'] ?? 'Not started';
export const dateLabel = (date: Date | string) =>
	new Intl.DateTimeFormat('en', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(date));
