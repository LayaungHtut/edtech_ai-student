// Query-only projections of Admin's canonical schema, inspected 2026-12-30.
// Never use this file to generate migrations. Omitted columns retain Admin defaults.
import {
	pgTable,
	uuid,
	text,
	timestamp,
	integer,
	boolean,
	numeric,
	jsonb,
	pgEnum
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').defaultRandom().primaryKey();
const date = (name: string) => timestamp(name, { withTimezone: true });
export const userStatus = pgEnum('user_status', [
	'active',
	'suspended',
	'pending_verification',
	'deactivated'
]);
export const appScope = pgEnum('app_scope', ['admin', 'teacher', 'student']);
export const roleScope = pgEnum('role_scope', ['admin', 'teacher', 'student']);
export const lifecycle = pgEnum('lifecycle_status', [
	'draft',
	'in_review',
	'published',
	'unpublished',
	'archived'
]);
export const users = pgTable('users', {
	id: id(),
	email: text('email').notNull(),
	passwordHash: text('password_hash').notNull(),
	status: userStatus('status').notNull().default('active'),
	failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
	lockedUntil: date('locked_until'),
	lastLoginAt: date('last_login_at'),
	passwordChangedAt: date('password_changed_at'),
	updatedAt: date('updated_at').defaultNow().notNull()
});
export const profiles = pgTable('profiles', {
	id: id(),
	userId: uuid('user_id').notNull(),
	firstName: text('first_name').notNull(),
	lastName: text('last_name').notNull(),
	displayName: text('display_name').notNull(),
	locale: text('locale').notNull().default('en-US'),
	timezone: text('timezone').notNull().default('UTC'),
	updatedAt: date('updated_at').defaultNow().notNull()
});
export const roles = pgTable('roles', {
	id: id(),
	slug: text('slug').notNull(),
	scope: roleScope('scope').notNull()
});
export const userRoles = pgTable('user_roles', {
	id: id(),
	userId: uuid('user_id').notNull(),
	roleId: uuid('role_id').notNull(),
	expiresAt: date('expires_at')
});
export const sessions = pgTable('sessions', {
	id: id(),
	userId: uuid('user_id').notNull(),
	tokenHash: text('token_hash').notNull(),
	appScope: appScope('app_scope').notNull(),
	expiresAt: date('expires_at').notNull(),
	revokedAt: date('revoked_at'),
	revokedReason: text('revoked_reason'),
	createdAt: date('created_at').defaultNow().notNull(),
	lastSeenAt: date('last_seen_at').defaultNow().notNull()
});
export const passwordResetTokens = pgTable('password_reset_tokens', {
	id: id(),
	userId: uuid('user_id').notNull(),
	tokenHash: text('token_hash').notNull(),
	expiresAt: date('expires_at').notNull(),
	usedAt: date('used_at')
});
export const authHandoffTokens = pgTable('auth_handoff_tokens', {
	id: id(),
	userId: uuid('user_id').notNull(),
	tokenHash: text('token_hash').notNull(),
	targetApp: appScope('target_app').notNull(),
	expiresAt: date('expires_at').notNull(),
	consumedAt: date('consumed_at')
});
export const curricula = pgTable('curricula', {
	id: id(),
	name: text('name').notNull(),
	description: text('description'),
	status: lifecycle('status').notNull()
});
export const subjects = pgTable('subjects', {
	id: id(),
	curriculumId: uuid('curriculum_id').notNull(),
	name: text('name').notNull(),
	description: text('description'),
	status: lifecycle('status').notNull(),
	sortOrder: integer('sort_order').notNull()
});
export const academicLevels = pgTable('academic_levels', {
	id: id(),
	name: text('name').notNull(),
	isActive: boolean('is_active').notNull()
});
export const chapters = pgTable('chapters', {
	id: id(),
	subjectId: uuid('subject_id').notNull(),
	academicLevelId: uuid('academic_level_id').notNull(),
	title: text('title').notNull(),
	status: lifecycle('status').notNull(),
	sortOrder: integer('sort_order').notNull()
});
export const topics = pgTable('topics', {
	id: id(),
	chapterId: uuid('chapter_id').notNull(),
	title: text('title').notNull(),
	status: lifecycle('status').notNull(),
	sortOrder: integer('sort_order').notNull()
});
export const concepts = pgTable('concepts', {
	id: id(),
	topicId: uuid('topic_id').notNull(),
	name: text('name').notNull(),
	description: text('description').notNull(),
	status: lifecycle('status').notNull(),
	estimatedMinutes: integer('estimated_minutes').notNull(),
	sortOrder: integer('sort_order').notNull()
});
export const relationshipType = pgEnum('concept_relationship_type', [
	'PARENT_CHILD',
	'PREREQUISITE',
	'RELATED_CONCEPT',
	'BUILDS_UPON',
	'COMMON_CONFUSION'
]);
export const conceptRelationships = pgTable('concept_relationships', {
	id: id(),
	sourceConceptId: uuid('source_concept_id').notNull(),
	targetConceptId: uuid('target_concept_id').notNull(),
	relationshipType: relationshipType('relationship_type').notNull(),
	notes: text('notes')
});
export const learningObjectives = pgTable('learning_objectives', {
	id: id(),
	conceptId: uuid('concept_id').notNull(),
	statement: text('statement').notNull(),
	sortOrder: integer('sort_order').notNull()
});
export const teachingMode = pgEnum('teaching_mode', [
	'visuals',
	'real_life_examples',
	'step_by_step',
	'derivation',
	'example_problems'
]);
export const sourceScope = pgEnum('content_source_scope', ['canonical', 'teacher']);
export const teachingMaterials = pgTable('teaching_materials', {
	id: id(),
	conceptId: uuid('concept_id').notNull(),
	teachingMode: teachingMode('teaching_mode').notNull(),
	title: text('title').notNull(),
	bodyMarkdown: text('body_markdown').notNull(),
	sourceScope: sourceScope('source_scope').notNull(),
	classroomId: uuid('classroom_id'),
	status: lifecycle('status').notNull()
});
export const mediaAssets = pgTable('media_assets', {
	id: id(),
	teachingMaterialId: uuid('teaching_material_id'),
	secureUrl: text('secure_url').notNull(),
	altText: text('alt_text'),
	mimeType: text('mime_type').notNull(),
	status: text('status').notNull()
});
export const classrooms = pgTable('classrooms', {
	id: id(),
	name: text('name').notNull(),
	curriculumId: uuid('curriculum_id'),
	subjectId: uuid('subject_id'),
	academicLevelId: uuid('academic_level_id'),
	status: text('status').notNull(),
	term: text('term')
});
export const classroomMemberships = pgTable('classroom_memberships', {
	id: id(),
	classroomId: uuid('classroom_id').notNull(),
	userId: uuid('user_id').notNull(),
	role: text('role').notNull(),
	status: text('status').notNull()
});
export const assessmentType = pgEnum('assessment_type', [
	'diagnostic',
	'formative',
	'summative',
	'practice_check',
	'retention_check'
]);
export const assessments = pgTable('assessments', {
	id: id(),
	title: text('title').notNull(),
	description: text('description'),
	curriculumId: uuid('curriculum_id'),
	version: integer('version').notNull(),
	passThresholdPct: numeric('pass_threshold_pct', { precision: 5, scale: 2 }).notNull(),
	assessmentType: assessmentType('assessment_type').notNull(),
	status: lifecycle('status').notNull(),
	timeLimitMinutes: integer('time_limit_minutes'),
	maxAttempts: integer('max_attempts'),
	classroomId: uuid('classroom_id'),
	sourceScope: sourceScope('source_scope').notNull()
});
export const assessmentAssignments = pgTable('assessment_assignments', {
	id: id(),
	assessmentId: uuid('assessment_id').notNull(),
	classroomId: uuid('classroom_id'),
	studentId: uuid('student_id'),
	availableFrom: date('available_from'),
	dueAt: date('due_at'),
	status: text('status').notNull()
});
export const attemptStatus = pgEnum('attempt_status', [
	'in_progress',
	'submitted',
	'graded',
	'abandoned'
]);
export const assessmentAttempts = pgTable('assessment_attempts', {
	id: id(),
	assessmentId: uuid('assessment_id').notNull(),
	assignmentId: uuid('assignment_id'),
	studentId: uuid('student_id').notNull(),
	attemptNumber: integer('attempt_number').notNull(),
	assessmentVersion: integer('assessment_version').notNull().default(1),
	questionSnapshotJson: jsonb('question_snapshot_json').$type<Record<string, unknown> | null>(),
	status: attemptStatus('status').notNull().default('in_progress'),
	scoreRaw: numeric('score_raw', { precision: 8, scale: 2 }),
	scoreMax: numeric('score_max', { precision: 8, scale: 2 }),
	scorePct: numeric('score_pct', { precision: 5, scale: 2 }),
	startedAt: date('started_at').defaultNow().notNull(),
	submittedAt: date('submitted_at'),
	gradedAt: date('graded_at')
});
export const assessmentQuestions = pgTable('assessment_questions', {
	id: id(),
	assessmentId: uuid('assessment_id'),
	sourceScope: sourceScope('source_scope').notNull(),
	version: integer('version').notNull(),
	questionType: text('question_type').notNull(),
	promptMarkdown: text('prompt_markdown').notNull(),
	solutionMarkdown: text('solution_markdown'),
	hintsJson: jsonb('hints_json').$type<string[]>().notNull(),
	points: numeric('points', { precision: 6, scale: 2 }).notNull(),
	status: lifecycle('status').notNull(),
	sortOrder: integer('sort_order').notNull()
});
export const answerOptions = pgTable('answer_options', {
	id: id(),
	questionId: uuid('question_id').notNull(),
	label: text('label').notNull(),
	optionMarkdown: text('option_markdown').notNull(),
	isCorrect: boolean('is_correct').notNull(),
	feedbackMarkdown: text('feedback_markdown'),
	misconceptionTagId: uuid('misconception_tag_id'),
	sortOrder: integer('sort_order').notNull()
});
export const studentResponses = pgTable('student_responses', {
	id: id(),
	attemptId: uuid('attempt_id').notNull(),
	questionId: uuid('question_id').notNull(),
	selectedOptionIdsJson: jsonb('selected_option_ids_json').$type<string[]>().notNull(),
	isCorrect: boolean('is_correct'),
	pointsAwarded: numeric('points_awarded', { precision: 6, scale: 2 }),
	detectedMisconceptionId: uuid('detected_misconception_id'),
	answeredAt: date('answered_at').defaultNow().notNull()
});
export const masteryRecords = pgTable('mastery_records', {
	id: id(),
	studentId: uuid('student_id').notNull(),
	conceptId: uuid('concept_id').notNull(),
	masteryScore: numeric('mastery_score', { precision: 5, scale: 2 }).notNull(),
	masteryState: text('mastery_state').notNull(),
	attemptsCount: integer('attempts_count').notNull(),
	lastEvaluatedAt: date('last_evaluated_at')
});
export const mistakeRecords = pgTable('mistake_records', {
	id: id(),
	studentId: uuid('student_id').notNull(),
	conceptId: uuid('concept_id').notNull(),
	errorSummary: text('error_summary').notNull(),
	aiAssistedDiagnosis: boolean('ai_assisted_diagnosis').notNull(),
	resolvedAt: date('resolved_at'),
	createdAt: date('created_at').notNull()
});
export const retentionSchedules = pgTable('retention_schedules', {
	id: id(),
	studentId: uuid('student_id').notNull(),
	conceptId: uuid('concept_id').notNull(),
	nextReviewAt: date('next_review_at').notNull(),
	lastReviewedAt: date('last_reviewed_at'),
	status: text('status').notNull()
});
export const eventType = pgEnum('learning_event_type', [
	'content_view',
	'practice_start',
	'practice_complete',
	'assessment_submit',
	'hint_request',
	'retention_review',
	'login'
]);
export const learningActivityEvents = pgTable('learning_activity_events', {
	id: id(),
	userId: uuid('user_id').notNull(),
	conceptId: uuid('concept_id'),
	eventType: eventType('event_type').notNull(),
	metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
	durationSeconds: integer('duration_seconds').notNull().default(0),
	occurredAt: date('occurred_at').defaultNow().notNull()
});
export const notifications = pgTable('notifications', {
	id: id(),
	userId: uuid('user_id').notNull(),
	title: text('title').notNull(),
	body: text('body').notNull(),
	isRead: boolean('is_read').notNull(),
	readAt: date('read_at'),
	createdAt: date('created_at').notNull()
});
export const platformSettings = pgTable('platform_settings', {
	id: id(),
	key: text('key').notNull(),
	valueJson: jsonb('value_json').$type<unknown>().notNull(),
	allowStudentOverride: boolean('allow_student_override').notNull(),
	allowClassroomOverride: boolean('allow_classroom_override').notNull()
});

// Admin migration 0002: query-only projections. Never generate migrations from this file.
export interface ReasoningNodeChoice {
	choiceId: string;
	label: string;
	requiredEvidence: string;
	targetStableNodeId: string | null;
	isTerminal: boolean;
}
export interface ReasoningNodeSourceRef {
	sourceLocatorId: string;
	evidenceRole: 'definition' | 'application_example' | 'teacher_extension';
}
export type FeedbackReleasePolicy =
	| 'after_submission'
	| 'after_grading'
	| 'after_due_date'
	| 'never_keys';
export type FoundationChangePolicy =
	| 'preserve_existing_passes'
	| 'invalidate_on_version_bump'
	| 'reevaluate_on_threshold_increase';
export type ClassroomTransferPolicy = 'portable_same_curriculum' | 'reverify_target_classroom';

export const chapterAssessmentConfigs = pgTable('chapter_assessment_configs', {
	id: id(),
	chapterId: uuid('chapter_id').notNull(),
	curriculumId: uuid('curriculum_id'),
	classroomId: uuid('classroom_id'),
	foundationAssessmentId: uuid('foundation_assessment_id').notNull(),
	foundationAssessmentVersion: integer('foundation_assessment_version').notNull(),
	mazeAssessmentId: uuid('maze_assessment_id').notNull(),
	mazeAssessmentVersion: integer('maze_assessment_version').notNull(),
	passThresholdPct: numeric('pass_threshold_pct', { precision: 5, scale: 2 }),
	maxFoundationAttempts: integer('max_foundation_attempts'),
	retryCooldownMinutes: integer('retry_cooldown_minutes').notNull(),
	availableFrom: date('available_from'),
	availableUntil: date('available_until'),
	feedbackReleasePolicy: text('feedback_release_policy').$type<FeedbackReleasePolicy>().notNull(),
	foundationChangePolicy: text('foundation_change_policy').$type<FoundationChangePolicy>().notNull(),
	classroomTransferPolicy: text('classroom_transfer_policy')
		.$type<ClassroomTransferPolicy>()
		.notNull(),
	publicationStatus: lifecycle('publication_status').notNull(),
	version: integer('version').notNull(),
	publishedAt: date('published_at')
});
export const assessmentQuestionRevisions = pgTable('assessment_question_revisions', {
	id: id(),
	questionId: uuid('question_id').notNull(),
	revisionNumber: integer('revision_number').notNull(),
	questionType: text('question_type').notNull(),
	promptMarkdown: text('prompt_markdown').notNull(),
	solutionMarkdown: text('solution_markdown'),
	optionsSnapshotJson: jsonb('options_snapshot_json').$type<unknown>().notNull(),
	sourceLocatorId: uuid('source_locator_id')
});
export const reasoningModels = pgTable('reasoning_models', {
	id: id(),
	code: text('code').notNull(),
	title: text('title').notNull(),
	description: text('description').notNull(),
	scope: text('scope').notNull(),
	curriculumId: uuid('curriculum_id'),
	subjectId: uuid('subject_id'),
	classroomId: uuid('classroom_id'),
	currentPublishedVersionId: uuid('current_published_version_id')
});
export const reasoningModelVersions = pgTable('reasoning_model_versions', {
	id: id(),
	modelId: uuid('model_id').notNull(),
	versionNumber: integer('version_number').notNull(),
	status: text('status').notNull(),
	changeSummary: text('change_summary').notNull(),
	publishedAt: date('published_at')
});
export const reasoningNodeRevisions = pgTable('reasoning_node_revisions', {
	id: id(),
	stableNodeId: text('stable_node_id').notNull(),
	modelVersionId: uuid('model_version_id').notNull(),
	revisionLabel: text('revision_label').notNull(),
	title: text('title').notNull(),
	kind: text('kind').notNull(),
	definition: text('definition').notNull(),
	appliesWhenJson: jsonb('applies_when_json').$type<string[]>().notNull(),
	doesNotApplyWhenJson: jsonb('does_not_apply_when_json').$type<string[]>().notNull(),
	recognitionPrompt: text('recognition_prompt'),
	choicesJson: jsonb('choices_json').$type<ReasoningNodeChoice[]>().notNull(),
	allowsTerminalClassification: boolean('allows_terminal_classification').notNull(),
	sourceRefsJson: jsonb('source_refs_json').$type<ReasoningNodeSourceRef[]>().notNull(),
	reviewState: text('review_state').notNull()
});
export const reasoningNodeRelationships = pgTable('reasoning_node_relationships', {
	id: id(),
	modelVersionId: uuid('model_version_id').notNull(),
	sourceStableNodeId: text('source_stable_node_id').notNull(),
	targetStableNodeId: text('target_stable_node_id').notNull(),
	relationshipType: text('relationship_type').notNull(),
	notes: text('notes')
});
export const questionClassificationReports = pgTable('question_classification_reports', {
	id: id(),
	questionId: uuid('question_id').notNull(),
	questionRevisionId: uuid('question_revision_id').notNull(),
	modelId: uuid('model_id').notNull(),
	modelVersionId: uuid('model_version_id').notNull(),
	sourceLocatorId: uuid('source_locator_id'),
	origin: text('origin').notNull(),
	coverageStatus: text('coverage_status').notNull(),
	coverageExplanation: text('coverage_explanation').notNull(),
	reviewState: text('review_state').notNull(),
	isOutdated: boolean('is_outdated').notNull()
});
export const classificationNodeLinks = pgTable('classification_node_links', {
	reportId: uuid('report_id').notNull(),
	nodeRevisionId: uuid('node_revision_id').notNull(),
	stableNodeId: text('stable_node_id').notNull(),
	sourceLocatorId: uuid('source_locator_id'),
	justification: text('justification').notNull()
});
export const sourceLocators = pgTable('source_locators', {
	id: id(),
	sourceDocumentId: uuid('source_document_id').notNull(),
	sourceRevision: integer('source_revision').notNull(),
	pdfPageIndex: integer('pdf_page_index').notNull(),
	printedPageLabel: text('printed_page_label'),
	chapterLabel: text('chapter_label'),
	sectionLabel: text('section_label'),
	itemType: text('item_type').notNull(),
	exerciseLabel: text('exercise_label'),
	questionLabel: text('question_label'),
	subquestionLabel: text('subquestion_label'),
	extractedExcerpt: text('extracted_excerpt'),
	correctedExcerpt: text('corrected_excerpt'),
	verifiedAt: date('verified_at')
});
export const sourceDocuments = pgTable('source_documents', {
	id: id(),
	sourceCode: text('source_code').notNull(),
	revision: integer('revision').notNull(),
	title: text('title').notNull(),
	classroomId: uuid('classroom_id'),
	reviewState: text('review_state').notNull()
});
