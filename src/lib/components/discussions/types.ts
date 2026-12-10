// Client-safe types and helpers for Fandom Discussions (the /f section).

/** A node of Fandom's rich-text post model (ProseMirror-style "jsonModel"). */
export interface RichMark {
	type: string;
	attrs?: Record<string, any>;
}
export interface RichNode {
	type: string;
	text?: string;
	marks?: RichMark[];
	attrs?: Record<string, any>;
	content?: RichNode[];
}

export interface DUser {
	id: string;
	name: string;
	avatar?: string;
}

export interface DImage {
	id?: number;
	url: string;
	width?: number;
	height?: number;
	mediaType?: string;
	position?: number;
}

export interface DOpenGraph {
	url: string;
	title?: string;
	description?: string;
	image?: string;
	siteName?: string;
}

export interface DPollAnswer {
	id: number;
	text: string;
	votes: number;
	image?: string;
}

export interface DPoll {
	id: number;
	question: string;
	answers: DPollAnswer[];
	totalVotes: number;
	/** Answer ids the current user voted for (null when anonymous / not voted). */
	userVotes: number[] | null;
}

export interface DContent {
	doc: RichNode | null;
	raw: string;
	images: DImage[];
	openGraphs: DOpenGraph[];
}

export interface DPost {
	id: string;
	threadId: string;
	author: DUser;
	/** Unix seconds. */
	created: number;
	/** Unix seconds of the last edit, when edited after posting. */
	edited?: number;
	upvotes: number;
	hasUpvoted: boolean;
	hasReported: boolean;
	position: number;
	isReply: boolean;
	isDeleted: boolean;
	isLocked: boolean;
	content: DContent;
	/** Raw attachments, kept so an edit can re-send the images it already has. */
	attachments: { contentImages: DImage[]; openGraphs: unknown[]; atMentions: unknown[] };
	/** For a user's contributions list. */
	threadTitle?: string;
	forumName?: string;
}

export interface DThread {
	id: string;
	title: string;
	forumId: string;
	forumName: string;
	author: DUser;
	created: number;
	replies: number;
	upvotes: number;
	hasUpvoted: boolean;
	hasReported: boolean;
	firstPostId: string;
	isLocked: boolean;
	isDeleted: boolean;
	funnel: string;
	poll?: DPoll;
	content: DContent;
	excerpt: string;
	tags: { title: string }[];
}

export interface DForum {
	id: string;
	name: string;
	description?: string;
	threadCount: number;
	allowsThreads: boolean;
}

export function avatarUrl(url: string | undefined, size = 64): string | undefined {
	if (!url) return undefined;
	if (/^https:\/\/static\.wikia\.nocookie\.net\/[0-9a-f-]{36}$/i.test(url)) {
		return `${url}/thumbnail/width/${size}/height/${size}`;
	}
	return url.startsWith('https://') ? url : undefined;
}

/** Fandom's discussion images are bare UUID URLs; ask the CDN for a sensible size. */
export function imageUrl(url: string, width = 800): string {
	if (/^https:\/\/static\.wikia\.nocookie\.net\/[0-9a-f-]{36}$/i.test(url)) {
		return `${url}/scale-to-width-down/${width}`;
	}
	return url;
}

export function timeAgo(epoch: number, now = Date.now() / 1000): string {
	const s = Math.max(0, Math.round(now - epoch));
	if (s < 60) return 'just now';
	const m = Math.floor(s / 60);
	if (m < 60) return `${m}m ago`;
	const h = Math.floor(m / 60);
	if (h < 24) return `${h}h ago`;
	const d = Math.floor(h / 24);
	if (d < 30) return `${d}d ago`;
	return new Date(epoch * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function fullDate(epoch: number): string {
	return new Date(epoch * 1000).toLocaleString();
}

export function threadUrl(wiki: string, id: string): string {
	return `/${wiki}/f/p/${id}`;
}

export function discussionsUserUrl(wiki: string, id: string): string {
	return `/${wiki}/f/u/${id}`;
}
