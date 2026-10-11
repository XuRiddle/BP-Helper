import { defaultRankedDraft, validateDraft, type KnowledgePack, type RankedDraft, type Region } from '@bp-helper/domain';
import { compatibleKnowledgeVersion } from './preferences';

export const rankedKey = (region: Region) => `bp-helper:${region}-ranked-draft:v1`;
export function parseRankedDraft(text: string | null, pack: KnowledgePack): RankedDraft | null {
  if (!text || text.length > 8000) return null;
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (typeof row.version !== 'string' || typeof row.region !== 'string' || typeof row.knowledgeVersion !== 'string'
    || typeof row.format !== 'string' || typeof row.mapId !== 'string' || typeof row.firstSide !== 'string'
    || typeof row.mySlot !== 'number' || typeof row.phase !== 'string' || typeof row.useMyPool !== 'boolean'
    || (row.plannedId !== null && typeof row.plannedId !== 'string') || !Array.isArray(row.picks)
    || typeof row.bans !== 'object' || row.bans === null || Array.isArray(row.bans)) return null;
  const bans = row.bans as Record<string, unknown>;
  if (!Array.isArray(bans.ally) || !Array.isArray(bans.enemy)) return null;
  if (!compatibleKnowledgeVersion(row.knowledgeVersion, pack)) return null;
  const draft = { ...value, knowledgeVersion: pack.context.knowledgeVersion } as RankedDraft;
  if (validateDraft(draft, pack)) return null;
  // Copy only published fields; unknown stored fields never become engine options.
  return { version: draft.version, region: draft.region, knowledgeVersion: draft.knowledgeVersion, format: draft.format,
    mapId: draft.mapId, firstSide: draft.firstSide, mySlot: draft.mySlot, phase: draft.phase, useMyPool: draft.useMyPool,
    plannedId: draft.plannedId, bans: { ally: [...draft.bans.ally], enemy: [...draft.bans.enemy] }, picks: [...draft.picks] };
}
export function loadRankedDraft(storage: Pick<Storage, 'getItem'>, pack: KnowledgePack): RankedDraft {
  return parseRankedDraft(storage.getItem(rankedKey(pack.context.region)), pack) ?? defaultRankedDraft(pack);
}
