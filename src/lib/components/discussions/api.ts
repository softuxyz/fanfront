// Client helper for the /[wiki]/f/api endpoint (votes, reports, poll votes).
export async function discussionsAction(wiki: string, body: Record<string, unknown>): Promise<any> {
	const res = await fetch(`/${wiki}/f/api`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
	let out: any = {};
	try {
		out = await res.json();
	} catch {}
	if (!res.ok || out.error) throw new Error(out.error ?? out.message ?? `HTTP ${res.status}`);
	return out;
}
