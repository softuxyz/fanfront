import { randomBytes } from 'node:crypto';
import { CookieJar } from 'tough-cookie';

/**
 * Server-side session. The browser only ever holds an opaque session id; the
 * Fandom cookies (and the bot password, used to log in again on another wiki
 * or after Fandom expires the session) stay in this process's memory.
 * Restarting the server logs everyone out.
 */
export interface Session {
	id: string;
	jar: CookieJar;
	creds?: { name: string; password: string };
	username?: string;
	/** Wikis where we've confirmed the Fandom login is live. */
	verified: Set<string>;
	lastSeen: number;
}

const sessions = new Map<string, Session>();
const MAX_IDLE = 1000 * 60 * 60 * 24 * 14; // two weeks

export const SESSION_COOKIE = 'ff_sid';

export function getSession(id: string | undefined): Session | undefined {
	if (!id) return undefined;
	const s = sessions.get(id);
	if (!s) return undefined;
	if (Date.now() - s.lastSeen > MAX_IDLE) {
		sessions.delete(id);
		return undefined;
	}
	s.lastSeen = Date.now();
	return s;
}

export function createSession(): Session {
	const s: Session = {
		id: randomBytes(24).toString('base64url'),
		jar: new CookieJar(),
		verified: new Set(),
		lastSeen: Date.now()
	};
	sessions.set(s.id, s);
	return s;
}

export function destroySession(id: string | undefined) {
	if (id) sessions.delete(id);
}
