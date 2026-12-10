import { fail, redirect } from '@sveltejs/kit';
import { MW, rethrow } from '#lib/server/mw.ts';
import { friendlyError, write } from '#lib/server/pagetools.ts';
import { uploadFile } from '#lib/server/upload.ts';
import { pageUrl } from '#lib/wiki.ts';
import type { Actions, PageServerLoad } from './$types';

interface License {
	group?: string;
	template?: string;
	label: string;
}

/** Parse MediaWiki:Licenses ("* Group" / "** Template|args|Label") into options. */
function parseLicenses(src: string): License[] {
	const out: License[] = [];
	for (const raw of src.split('\n')) {
		const line = raw.trim();
		if (line.startsWith('**')) {
			const parts = line.slice(2).split('|').map((s) => s.trim());
			const label = parts.length > 1 ? parts.pop()! : parts[0];
			const template = parts.join('|');
			if (template && template !== '-') out.push({ template, label });
		} else if (line.startsWith('*')) {
			out.push({ group: line.slice(1).trim().replace(/:$/, ''), label: '' });
		}
	}
	return out;
}

export const load: PageServerLoad = async ({ params, url, locals }) => {
	let target = url.searchParams.get('target')?.replace(/^(File|Image):/i, '').replace(/_/g, ' ') ?? '';
	const reupload = url.searchParams.has('reupload') && !!target;
	const mw = new MW(params.wiki, locals.session);
	try {
		const d = await mw.get({
			action: 'query',
			meta: 'siteinfo|allmessages',
			siprop: 'fileextensions|general',
			ammessages: 'licenses',
			titles: target ? `File:${target}` : undefined,
			redirects: !!target,
			prop: target ? 'imageinfo' : undefined,
			iiprop: 'url|size|mime',
			iiurlwidth: 300
		});
		const page = d.query.pages?.[0];
		const ii = page?.imageinfo?.[0];
		// Re-upload to the file a redirect points to, not over the redirect.
		if (page?.title && d.query.redirects?.length) target = page.title.slice(page.title.indexOf(':') + 1);
		return {
			target,
			reupload,
			existing: ii
				? { title: page.title as string, url: ii.url as string, thumburl: ii.thumburl as string | undefined, mime: ii.mime as string, size: ii.size as number }
				: undefined,
			extensions: (d.query.fileextensions ?? []).map((e: any) => e.ext) as string[],
			maxSize: (d.query.general?.maxuploadsize as number | undefined) ?? undefined,
			uploadsEnabled: d.query.general?.uploadsenabled !== false,
			licenses: parseLicenses(d.query.allmessages?.[0]?.content ?? '')
		};
	} catch (e) {
		rethrow(e);
	}
};

interface Warning {
	text: string;
	file?: string;
}

/** Turn the API's upload warnings into readable lines. */
function describeWarnings(w: Record<string, any>): Warning[] {
	const out: Warning[] = [];
	for (const [k, v] of Object.entries(w)) {
		switch (k) {
			case 'exists':
				out.push({ text: 'A file with this name already exists. Uploading will replace it with a new version:', file: String(v) });
				break;
			case 'exists-normalized':
				out.push({ text: 'A file with a very similar name (different extension case) exists:', file: String(v) });
				break;
			case 'duplicate':
				for (const f of v as string[]) out.push({ text: 'This exact file is already uploaded as:', file: f });
				break;
			case 'duplicate-archive':
				out.push({ text: 'This exact file was uploaded before and deleted, as:', file: String(v) });
				break;
			case 'was-deleted':
				out.push({ text: 'A file with this name was deleted before.', file: String(v) });
				break;
			case 'page-exists':
				out.push({ text: 'A description page with this name exists but has no file.', file: String(v) });
				break;
			case 'badfilename':
				out.push({ text: `The name was changed to “${v}”.` });
				break;
			case 'filetype-unwanted-type':
				out.push({ text: `This file type isn't preferred on this wiki (${Array.isArray(v) ? v.join(', ') : v}).` });
				break;
			case 'large-file':
				out.push({ text: 'The file is larger than recommended.' });
				break;
			case 'emptyfile':
				out.push({ text: 'The file is empty.' });
				break;
			case 'nochange':
				out.push({ text: 'This file is identical to the current version.' });
				break;
			case 'duplicateversions':
				out.push({ text: 'This file is identical to an older version of this file.' });
				break;
			default:
				out.push({ text: `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}` });
		}
	}
	return out;
}

function pageText(description: string, license: string): string {
	let t = '== Summary ==\n' + (description.trim() || '') + '\n';
	if (license.trim()) t += '\n== Licensing ==\n' + (license.includes('{{') ? license : `{{${license}}}`) + '\n';
	return t;
}

export const actions: Actions = {
	upload: async ({ request, params, locals }) => {
		const f = await request.formData();
		const file = f.get('file');
		const reupload = f.get('reupload') === '1';
		const description = String(f.get('description') ?? '');
		const license = String(f.get('license') ?? '');
		const comment = String(f.get('comment') ?? '');
		const ignorewarnings = f.get('ignorewarnings') === 'on';
		let filename = String(f.get('filename') ?? '').trim().replace(/^(File|Image):/i, '');
		const keep = { filename, description, license, comment };

		if (!locals.session?.creds) return fail(401, { ...keep, error: 'You need to log in to upload files.' });
		if (!(file instanceof File) || file.size === 0) return fail(400, { ...keep, error: 'Choose a file to upload.' });
		filename ||= file.name;
		keep.filename = filename;

		const text = reupload ? undefined : pageText(description, license);
		let r;
		try {
			r = await uploadFile(params.wiki, locals.session, {
				file,
				filename,
				text,
				comment: comment || (reupload ? undefined : description.slice(0, 200)),
				ignorewarnings,
				watch: f.get('watch') === 'on'
			});
			// Re-uploading over the same name always warns "exists": that's the point.
			if (reupload && r.result === 'Warning' && r.filekey && Object.keys(r.warnings ?? {}).every((k) => k === 'exists')) {
				const d = await write(params.wiki, locals.session, {
					action: 'upload',
					filename,
					filekey: r.filekey,
					comment: comment || undefined,
					ignorewarnings: true
				});
				r = d.upload;
			}
		} catch (e) {
			return fail(400, { ...keep, error: friendlyError(e) });
		}

		if (r?.result === 'Success') redirect(303, pageUrl(params.wiki, `File:${r.filename ?? filename}`));
		if (r?.result === 'Warning') {
			return fail(409, {
				...keep,
				filename: (r.warnings?.badfilename as string | undefined) ?? filename,
				warnings: describeWarnings(r.warnings ?? {}),
				filekey: r.filekey,
				text,
				error: undefined
			});
		}
		return fail(400, { ...keep, error: `Upload failed: ${JSON.stringify(r)}` });
	},

	/** Finish an upload that stopped on warnings, from Fandom's stash (no need to send the file again). */
	finish: async ({ request, params, locals }) => {
		const f = await request.formData();
		const filename = String(f.get('filename') ?? '');
		const filekey = String(f.get('filekey') ?? '');
		const text = String(f.get('text') ?? '') || undefined;
		const comment = String(f.get('comment') ?? '');
		const keep = { filename, comment, description: '', license: '' };
		if (!filekey) return fail(400, { ...keep, error: 'The pending upload expired; choose the file again.' });
		let d;
		try {
			d = await write(params.wiki, locals.session, {
				action: 'upload',
				filename,
				filekey,
				text,
				comment: comment || undefined,
				ignorewarnings: true
			});
		} catch (e) {
			return fail(400, { ...keep, error: friendlyError(e) });
		}
		const r = d.upload;
		if (r?.result === 'Success') redirect(303, pageUrl(params.wiki, `File:${r.filename ?? filename}`));
		return fail(400, { ...keep, error: `Upload failed: ${JSON.stringify(r)}` });
	}
};
