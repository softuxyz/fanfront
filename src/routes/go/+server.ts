import { redirect } from '@sveltejs/kit';
import { resolveInput } from '#lib/wiki.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
	const target = resolveInput(url.searchParams.get('u') ?? '');
	redirect(303, target ?? '/?bad=1');
};
