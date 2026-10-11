import type { Region } from './index.js';
import { isRankedMode } from './modes.js';
import type { KnowledgePack, KnowledgeSource, MapKnowledge } from './knowledge.js';

export type DraftSide = 'ally' | 'enemy';
export type RankedFormat = 'turn-pick' | 'ban-all-pick' | 'all-pick';
export const RANKED_VERSION = 'ranked-2026-10-12.1';
export const RANKED_RULE_SOURCE: KnowledgeSource = {
  id: 'ranked-official-20261012', title: 'Supercell Support · 当前排位分段规则',
  url: 'https://support.supercell.com/brawl-stars/en/articles/about-ranked-3.html', publisher: 'Supercell', checkedAt: '2026-10-12',
  rightsStatus: 'conditional-policy', allowedUses: ['original-facts', 'original-rule'],
  rightsNote: '只核对分段流程并自行编写界面与状态机。国服采用独立参考假设，不把国际服说明认定为国服已核验事实。',
};
export const RANKED_MAP_SOURCES: Readonly<Record<Region, KnowledgeSource>> = {
  global: { ...RANKED_RULE_SOURCE, id: 'ranked-global-featured-20261012', title: 'Supercell · August 2026 公告中的排位精选地图',
    url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/' },
  cn: { ...RANKED_RULE_SOURCE, id: 'ranked-cn-reference-20261012', title: '国服前一版参考 · June 2026 公告中的排位精选地图',
    url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-june-2026/' },
};
export const RANKED_FORMATS: Readonly<Record<RankedFormat, { title: string; note: string }>> = {
  'turn-pick': { title: '轮流 BP · 神话及以上参考', note: '禁用后按 1–2–2–1 轮流选人，BO3；国际服说明要求12位11级英雄。国服请按实际客户端确认。' },
  'ban-all-pick': { title: '禁用 + 同时选人 · 钻石参考', note: 'BO1，有禁用但没有六手先后顺序；登记实际已知阵容，未知对手只作条件情景。国际服说明要求9位9级英雄。' },
  'all-pick': { title: '同时选人 · 青铜至黄金参考', note: 'BO1，无禁用和轮流选人。只对实际已知的英雄作分析；国际服说明要求3位9级英雄。' },
};
export const DRAFT_MECHANIC_SOURCES: readonly KnowledgeSource[] = [
  { ...RANKED_RULE_SOURCE, id: 'draft-mechanics-2026-feb', title: 'Supercell · February 2026 柯莱特百分比伤害机制', url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-february-2026/' },
  { ...RANKED_RULE_SOURCE, id: 'draft-mechanics-2026-jun', title: 'Supercell · June 2026 格尔对近身进攻的能力说明', url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-june-2026/' },
  { ...RANKED_RULE_SOURCE, id: 'draft-mechanics-2026-aug', title: 'Supercell · August 2026 科斯莫移动封锁能力', url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/' },
];
// These announcements list featured additions, not the full live Ranked pool.
const featuredIds: Readonly<Record<Region, readonly string[]>> = {
  global: ['15001021', '15000143', '15001310', '15001023'],
  cn: ['15000343', '15000008', '15001021', '15000143', '15001310'],
};
export function rankedFeaturedMaps(pack: KnowledgePack): MapKnowledge[] {
  return pack.maps.filter(map => featuredIds[pack.context.region].includes(map.id));
}

export interface DraftSlot { index: number; side: DraftSide; teamSlot: 1 | 2 | 3 }
export interface RankedDraft {
  version: string;
  region: Region;
  knowledgeVersion: string;
  format: RankedFormat;
  mapId: string;
  firstSide: DraftSide;
  mySlot: 1 | 2 | 3;
  phase: 'ban' | 'pick';
  bans: Record<DraftSide, (string | null)[]>;
  picks: (string | null)[];
  plannedId: string | null;
  useMyPool: boolean;
}
export function draftSlots(draft: Pick<RankedDraft, 'firstSide' | 'format'>): DraftSlot[] {
  const other = draft.firstSide === 'ally' ? 'enemy' : 'ally';
  const sides: DraftSide[] = draft.format === 'turn-pick'
    ? [draft.firstSide, other, other, draft.firstSide, draft.firstSide, other]
    : ['ally', 'ally', 'ally', 'enemy', 'enemy', 'enemy'];
  const counts = { ally: 0, enemy: 0 };
  return sides.map((side, index) => ({ index, side, teamSlot: ++counts[side] as 1 | 2 | 3 }));
}
export function nextDraftSlot(draft: RankedDraft): DraftSlot | undefined {
  if (draft.phase !== 'pick') return undefined;
  const slots = draftSlots(draft);
  return draft.format === 'turn-pick' ? slots.find(slot => !draft.picks[slot.index])
    : slots.find(slot => slot.side === 'ally' && slot.teamSlot === draft.mySlot && !draft.picks[slot.index]);
}
export function defaultRankedDraft(pack: KnowledgePack): RankedDraft {
  return { version: RANKED_VERSION, region: pack.context.region, knowledgeVersion: pack.context.knowledgeVersion,
    format: 'turn-pick', mapId: rankedFeaturedMaps(pack)[0]?.id ?? pack.maps[0]!.id,
    firstSide: 'ally', mySlot: 1, phase: 'ban', bans: { ally: [null, null, null], enemy: [null, null, null] },
    picks: [null, null, null, null, null, null], plannedId: null, useMyPool: false };
}
export function validateDraft(draft: RankedDraft, pack: KnowledgePack): string | null {
  if (draft.region !== pack.context.region || draft.knowledgeVersion !== pack.context.knowledgeVersion || draft.version !== RANKED_VERSION) return 'BP 草稿与服务器或知识版本不一致。';
  if (!Object.hasOwn(RANKED_FORMATS, draft.format) || !['ally', 'enemy'].includes(draft.firstSide)
    || ![1, 2, 3].includes(draft.mySlot) || !['ban', 'pick'].includes(draft.phase) || typeof draft.useMyPool !== 'boolean') return 'BP 规则或选位无效。';
  if (!pack.maps.some(map => map.id === draft.mapId && isRankedMode(map.modeId))) return '地图不在此服务器的排位参考范围中。';
  const known = (id: string | null) => id === null || (typeof id === 'string' && pack.brawlers.some(b => b.id === id));
  if (!draft.bans || !Array.isArray(draft.bans.ally) || !Array.isArray(draft.bans.enemy)
    || [draft.bans.ally, draft.bans.enemy].some(ids => ids.length !== 3 || !ids.every(known)
      || new Set(ids.filter(Boolean)).size !== ids.filter(Boolean).length)) return '每方至多三个禁用，同队禁用不可重复或含未知英雄。';
  if (!Array.isArray(draft.picks) || draft.picks.length !== 6 || !draft.picks.every(known) || !known(draft.plannedId)) return '选人槽位或计划英雄无效。';
  const picks = draft.picks.filter(Boolean);
  // Turn-pick heroes are globally unique. Blind All Pick may reveal the same hero on opposite teams.
  const groups = draft.format === 'turn-pick' ? [picks] : [draft.picks.slice(0, 3).filter(Boolean), draft.picks.slice(3).filter(Boolean)];
  if (groups.some(ids => new Set(ids).size !== ids.length) || picks.some(id => [...draft.bans.ally, ...draft.bans.enemy].includes(id))) return '英雄已被禁用或在相应阵容中重复。';
  if (draft.phase === 'ban' && picks.length) return '禁用阶段不能包含已选英雄。';
  if (draft.format === 'all-pick' && (draft.phase === 'ban' || [...draft.bans.ally, ...draft.bans.enemy].some(Boolean))) return '无禁用规则不能填写禁用。';
  if (draft.format === 'turn-pick') {
    const gap = draft.picks.indexOf(null);
    if (gap >= 0 && draft.picks.slice(gap).some(Boolean)) return '轮流选人必须按顺序记录，不能跳过位置。';
  }
  return null;
}
export type DraftAction =
  | { type: 'ban'; side: DraftSide; slot: number; id: string | null }
  | { type: 'pick'; index: number; id: string | null }
  | { type: 'start' }
  | { type: 'return-bans' }
  | { type: 'reset' }
  | { type: 'setup'; firstSide?: DraftSide; format?: RankedFormat; mapId?: string; mySlot?: 1 | 2 | 3; useMyPool?: boolean; plannedId?: string | null };
export function updateDraft(draft: RankedDraft, action: DraftAction, pack: KnowledgePack): { status: 'ok'; draft: RankedDraft } | { status: 'blocked'; message: string } {
  const initialIssue = validateDraft(draft, pack);
  if (initialIssue) return { status: 'blocked', message: initialIssue };
  let next: RankedDraft = { ...draft, bans: { ally: [...draft.bans.ally], enemy: [...draft.bans.enemy] }, picks: [...draft.picks] };
  if (action.type === 'ban') {
    if (draft.phase !== 'ban' || draft.format === 'all-pick' || !Number.isInteger(action.slot) || action.slot < 0 || action.slot > 2) return { status: 'blocked', message: '请在禁用阶段填写有效禁用位置。' };
    next.bans[action.side][action.slot] = action.id;
  } else if (action.type === 'pick') {
    const firstEmpty = draft.picks.indexOf(null);
    if (draft.phase !== 'pick' || !Number.isInteger(action.index) || action.index < 0 || action.index > 5
      || (draft.format === 'turn-pick' && firstEmpty >= 0 && action.index > firstEmpty)) return { status: 'blocked', message: '请先记录前一手，再选择当前位置。' };
    if (action.id !== draft.picks[action.index] && draft.format === 'turn-pick') next.picks = draft.picks.map((id, i) => i < action.index ? id : i === action.index ? action.id : null);
    else next.picks[action.index] = action.id;
  } else if (action.type === 'start') next.phase = 'pick';
  else if (action.type === 'return-bans') { next.picks.fill(null); next.phase = next.format === 'all-pick' ? 'pick' : 'ban'; }
  else if (action.type === 'reset') next = { ...defaultRankedDraft(pack), mapId: draft.mapId, firstSide: draft.firstSide, format: draft.format, mySlot: draft.mySlot, useMyPool: draft.useMyPool, phase: draft.format === 'all-pick' ? 'pick' : 'ban' };
  else if (action.type === 'setup') {
    const { type: _, ...changes } = action;
    next = { ...next, ...changes };
    if (next.firstSide !== draft.firstSide || next.format !== draft.format || next.mapId !== draft.mapId) {
      next.picks.fill(null);
      if (next.format !== draft.format) next.bans = { ally: [null, null, null], enemy: [null, null, null] };
      next.phase = next.format === 'all-pick' ? 'pick' : 'ban';
    }
  }
  const issue = validateDraft(next, pack);
  return issue ? { status: 'blocked', message: issue } : { status: 'ok', draft: next };
}

