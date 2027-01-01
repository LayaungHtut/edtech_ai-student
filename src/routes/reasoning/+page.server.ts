import { z } from 'zod';
import { getReasoningExplorerData } from '#lib/server/reasoning/read.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.student) {
		return { explorer: null, initialNodeId: null };
	}
	const modelParam = url.searchParams.get('model');
	const subjectParam = url.searchParams.get('subject');
	const nodeParam = url.searchParams.get('node');
	const modelId = modelParam && z.uuid().safeParse(modelParam).success ? modelParam : null;
	const subjectId = subjectParam && z.uuid().safeParse(subjectParam).success ? subjectParam : null;
	const explorer = await getReasoningExplorerData(locals.student.id, { modelId, subjectId });
	return { explorer, initialNodeId: nodeParam };
};
