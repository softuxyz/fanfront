// Is this instance behind the FanFront repository? The server asks GitHub's
// compare API every few hours (sending nothing but the build's commit id) and
// pages show a banner when there's an update worth installing.
//
// UPDATE_CHECK=off turns it off; UPDATE_REPO=owner/name[@branch] follows a fork.

export interface UpdateInfo {
	/** Commits on the branch since this build. */
	behind: number;
	/** The newest commit on the branch. */
	latest: string;
	latestDate?: string;
	/** github.com page listing what changed. */
	compareUrl: string;
	/** How to update. */
	guideUrl: string;
}

export const VERSION = {
	commit: __FANFRONT_COMMIT__,
	short: __FANFRONT_COMMIT__.slice(0, 7),
	built: __FANFRONT_BUILT__
};

const OK_EVERY = 6 * 60 * 60 * 1000;
const RETRY_EVERY = 60 * 60 * 1000;

/** Changes that don't affect a running instance, so they don't count as an update. */
const IGNORED = /(^|\/)[^/]*\.md$|^docs\/|^\.github\/|^scripts\/|^LICENSE$|^\.vscode\//;

let cached: UpdateInfo | null = null;
let nextCheck = 0;
let running: Promise<void> | undefined;

function repo() {
	const [name, branch] = (process.env.UPDATE_REPO?.trim() || 'softuxyz/fanfront').split('@');
	return { name, branch: branch || 'main' };
}

export function updateCheckEnabled(): boolean {
	const v = process.env.UPDATE_CHECK?.trim().toLowerCase();
	return !!VERSION.commit && v !== 'off' && v !== 'false' && v !== '0';
}

async function check(): Promise<void> {
	const { name, branch } = repo();
	const res = await fetch(
		`https://api.github.com/repos/${name}/compare/${VERSION.commit}...${encodeURIComponent(branch)}`,
		{
			headers: { accept: 'application/vnd.github+json', 'user-agent': 'FanFront-update-check' },
			signal: AbortSignal.timeout(10_000)
		}
	);
	// 404: this commit isn't in the repository (a fork or local commits). Nothing to say.
	if (res.status === 404) {
		cached = null;
		return;
	}
	if (!res.ok) throw new Error(`GitHub compare: HTTP ${res.status}`);
	const d = await res.json();
	// compare/BUILD...BRANCH: ahead_by is how many commits the branch has that this build lacks.
	const missing: number = d.ahead_by ?? 0;
	const files: { filename: string }[] = d.files ?? [];
	const relevant = missing > 0 && (files.length === 0 || files.some((f) => !IGNORED.test(f.filename)));
	if (!relevant) {
		cached = null;
		return;
	}
	const last = d.commits?.at(-1);
	cached = {
		behind: missing,
		latest: last?.sha ?? branch,
		latestDate: last?.commit?.committer?.date,
		compareUrl: `https://github.com/${name}/compare/${VERSION.short}...${encodeURIComponent(branch)}`,
		guideUrl: `https://github.com/${name}/blob/${encodeURIComponent(branch)}/docs/self-hosting.md#updating`
	};
}

/** Start a check if one is due. Never waits for GitHub. */
export function refreshUpdateInfo(): void {
	if (!updateCheckEnabled() || running || Date.now() < nextCheck) return;
	running = check()
		.then(() => {
			nextCheck = Date.now() + OK_EVERY;
		})
		.catch((e) => {
			console.warn(`Update check failed: ${e instanceof Error ? e.message : e}`);
			nextCheck = Date.now() + RETRY_EVERY;
		})
		.finally(() => {
			running = undefined;
		});
}

/** The last known update, if this instance is behind. */
export function updateInfo(): UpdateInfo | null {
	refreshUpdateInfo();
	return cached;
}
