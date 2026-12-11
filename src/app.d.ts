// See https://svelte.dev/docs/kit/types#app.d.ts
import type { Session } from '#lib/server/session.ts';

declare global {
	/** The git commit this build was made from, or '' if unknown. */
	const __FANFRONT_COMMIT__: string;
	/** When this build was made (ISO date). */
	const __FANFRONT_BUILT__: string;

	namespace App {
		interface Locals {
			session?: Session;
		}
	}
}

export {};
