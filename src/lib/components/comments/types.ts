// Shapes shared by the comments/walls server code and components.

export interface Author {
	id: string;
	name: string;
	avatar?: string;
}

export interface Post {
	id: string;
	author: Author;
	/** ISO timestamp. */
	created: string;
	/** Name of whoever last edited the post, when it was edited. */
	editedBy?: string;
	html: string;
	/** Plain-text version of the body, for the edit box. */
	text: string;
	/** True when the post has images/embeds/lists that a plain-text edit would lose. */
	rich: boolean;
	upvotes: number;
	upvoted: boolean;
	canEdit: boolean;
	canDelete: boolean;
}

export interface CommentThread {
	id: string;
	first: Post;
	replies: Post[];
}

export interface CommentsPage {
	threads: CommentThread[];
	total: number;
	hasMore: boolean;
	readOnly: boolean;
}
