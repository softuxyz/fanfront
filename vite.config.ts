import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

/**
 * The commit this build comes from, so an instance can tell when it's out of
 * date. FANFRONT_COMMIT wins; otherwise ask git, or read .git directly (the
 * Docker build image has no git).
 */
function buildCommit(): string {
	const fromEnv = process.env.FANFRONT_COMMIT?.trim();
	if (fromEnv) return fromEnv;
	try {
		return execFileSync('git', ['rev-parse', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
	} catch {}
	try {
		let dir = resolve('.git');
		if (statSync(dir).isFile()) dir = resolve(readFileSync(dir, 'utf8').replace(/^gitdir:\s*/, '').trim());
		const common = existsSync(join(dir, 'commondir'))
			? resolve(dir, readFileSync(join(dir, 'commondir'), 'utf8').trim())
			: dir;
		const head = readFileSync(join(dir, 'HEAD'), 'utf8').trim();
		const ref = head.match(/^ref:\s*(.+)$/)?.[1];
		if (!ref) return head;
		for (const d of [dir, common]) {
			const f = join(d, ref);
			if (existsSync(f)) return readFileSync(f, 'utf8').trim();
		}
		const packed = readFileSync(join(common, 'packed-refs'), 'utf8');
		return packed.split('\n').find((l) => l.endsWith(' ' + ref))?.split(' ')[0] ?? '';
	} catch {
		return '';
	}
}

const commit = buildCommit();

export default defineConfig({
	define: {
		__FANFRONT_COMMIT__: JSON.stringify(/^[0-9a-f]{40}$/.test(commit) ? commit : ''),
		__FANFRONT_BUILT__: JSON.stringify(new Date().toISOString())
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter()
		})
	]
});
