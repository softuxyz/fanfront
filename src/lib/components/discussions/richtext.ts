// Client-safe conversion between the composer's plain text and Fandom's jsonModel.
import type { RichMark, RichNode } from './types.ts';

const URL_RE = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]}'"]/g;

/** Inline text with **bold**, *italic* and bare URLs -> text nodes. */
function inline(line: string): RichNode[] {
	const out: RichNode[] = [];
	const push = (text: string, marks: RichMark[]) => {
		if (!text) return;
		// Autolink URLs inside this run.
		let last = 0;
		for (const m of text.matchAll(URL_RE)) {
			if (m.index! > last) out.push(node(text.slice(last, m.index), marks));
			out.push(node(m[0], [...marks, { type: 'link', attrs: { href: m[0], title: null } }]));
			last = m.index! + m[0].length;
		}
		if (last < text.length) out.push(node(text.slice(last), marks));
	};
	const node = (text: string, marks: RichMark[]): RichNode =>
		marks.length ? { type: 'text', marks, text } : { type: 'text', text };

	const re = /\*\*(.+?)\*\*|(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/g;
	let last = 0;
	for (const m of line.matchAll(re)) {
		push(line.slice(last, m.index), []);
		if (m[1] !== undefined) push(m[1], [{ type: 'strong' }]);
		else push(m[2], [{ type: 'em' }]);
		last = m.index! + m[0].length;
	}
	push(line.slice(last), []);
	return out;
}

function paragraph(line: string): RichNode {
	const content = inline(line);
	return content.length ? { type: 'paragraph', content } : { type: 'paragraph' };
}

/**
 * Convert the plain-text editor's contents into a jsonModel document.
 * Each line becomes a paragraph (like Fandom's editor); "- " / "1. " lines
 * become lists, ``` fences a code block, and "[image N]" lines re-insert an
 * image the post already had.
 */
export function textToDoc(text: string, imageCount = 0): RichNode {
	const lines = text.replace(/\r\n?/g, '\n').replace(/\s+$/, '').split('\n');
	const content: RichNode[] = [];
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		if (line.trim() === '```') {
			const code: string[] = [];
			for (i++; i < lines.length && lines[i].trim() !== '```'; i++) code.push(lines[i]);
			const t = code.join('\n');
			content.push(t ? { type: 'code_block', content: [{ type: 'text', text: t }] } : { type: 'code_block' });
			continue;
		}
		const img = line.trim().match(/^\[image (\d+)\]$/i);
		if (img && Number(img[1]) >= 1 && Number(img[1]) <= imageCount) {
			content.push({ type: 'image', attrs: { id: Number(img[1]) - 1 } });
			continue;
		}
		const bullet = /^\s*[-•]\s+/;
		const ordered = /^\s*\d+[.)]\s+/;
		const kind = bullet.test(line) ? 'bulletList' : ordered.test(line) ? 'orderedList' : null;
		if (kind) {
			const re = kind === 'bulletList' ? bullet : ordered;
			const items: RichNode[] = [];
			for (; i < lines.length && re.test(lines[i]); i++) {
				items.push({ type: 'listItem', content: [paragraph(lines[i].replace(re, ''))] });
			}
			i--;
			content.push({ type: kind, attrs: { createdWith: null }, content: items });
			continue;
		}
		content.push(paragraph(line));
	}
	while (content.length && content[0].type === 'paragraph' && !content[0].content) content.shift();
	return { type: 'doc', content };
}

/** Plain text of a document, as Fandom stores it in rawContent/body. */
export function docToRaw(doc: RichNode): string {
	const text = (n: RichNode): string => (n.type === 'text' ? (n.text ?? '') : (n.content ?? []).map(text).join(''));
	const lines: string[] = [];
	for (const b of doc.content ?? []) {
		if (b.type === 'bulletList' || b.type === 'orderedList') {
			for (const li of b.content ?? []) lines.push(text(li));
		} else if (b.type !== 'image' && b.type !== 'openGraph') {
			lines.push(text(b));
		}
	}
	return lines.join('\n');
}

/** The reverse of textToDoc, for prefilling the editor when editing a post. */
export function docToText(doc: RichNode | null, raw: string): string {
	if (!doc) return raw;
	let imageNo = 0;
	const inlineText = (nodes: RichNode[] | undefined): string =>
		(nodes ?? [])
			.map((n) => {
				if (n.type !== 'text') return inlineText(n.content);
				let t = n.text ?? '';
				const marks = (n.marks ?? []).map((m) => m.type);
				const link = n.marks?.find((m) => m.type === 'link')?.attrs?.href;
				if (link && link !== t) t = `${t} (${link})`;
				if (marks.includes('em') && t.trim()) t = `*${t}*`;
				if (marks.includes('strong') && t.trim()) t = `**${t}**`;
				return t;
			})
			.join('');
	const lines: string[] = [];
	for (const b of doc.content ?? []) {
		switch (b.type) {
			case 'paragraph':
				lines.push(inlineText(b.content));
				break;
			case 'bulletList':
			case 'orderedList':
				(b.content ?? []).forEach((li, i) =>
					lines.push(`${b.type === 'bulletList' ? '-' : `${i + 1}.`} ${(li.content ?? []).map((p) => inlineText(p.content)).join(' ')}`)
				);
				break;
			case 'code_block':
				lines.push('```', inlineText(b.content), '```');
				break;
			case 'image':
				lines.push(`[image ${(b.attrs?.id ?? imageNo) + 1}]`);
				imageNo++;
				break;
			case 'openGraph':
				if (b.attrs?.url) lines.push(String(b.attrs.url));
				break;
			default:
				lines.push(inlineText(b.content));
		}
	}
	return lines.join('\n');
}

