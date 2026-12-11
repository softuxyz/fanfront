import { updateInfo, VERSION } from '#lib/server/updates.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({ version: VERSION.short, update: updateInfo() });
