/** Same path and query as `url`, with some parameters replaced (undefined/'' removes them). */
export function withParams(
	url: { pathname: string; searchParams: { toString(): string } },
	changes: Record<string, string | number | undefined | null>
): string {
	const q = new URLSearchParams(url.searchParams.toString());
	for (const [k, v] of Object.entries(changes)) {
		if (v === undefined || v === null || v === '') q.delete(k);
		else q.set(k, String(v));
	}
	const s = q.toString();
	return s ? `${url.pathname}?${s}` : url.pathname;
}

/** Namespace options (id, name) for pickers; main namespace shown as "(Main)". */
export function namespaceOptions(namespaces: Record<number, string>): [number, string][] {
	return Object.entries(namespaces)
		.map(([id, name]) => [Number(id), name || '(Main)'] as [number, string])
		.filter(([id]) => id >= 0)
		.sort((a, b) => a[0] - b[0]);
}
