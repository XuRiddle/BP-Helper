import type { ModeId } from './knowledge.js';

export const RANKED_MODE_IDS: readonly ModeId[] = ['gem-grab', 'brawl-ball', 'heist', 'bounty', 'hot-zone', 'knockout'];
export const isRankedMode = (id: ModeId) => RANKED_MODE_IDS.includes(id);
export const lineupSize = (id: ModeId): 3 | 5 => id === 'brawl-ball-5v5' || id === 'knockout-5v5' ? 5 : 3;
export const lineupLabel = (id: ModeId) => id === 'duels' ? '1v1 · 三位依次出场' : `${lineupSize(id)}v${lineupSize(id)}`;
