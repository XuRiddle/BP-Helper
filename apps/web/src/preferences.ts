import { lineupSize, type Comfort, type KnowledgePack, type MapTerrain, type ModeId, type PoolEntry, type Region } from '@bp-helper/domain';

export interface Preferences {
  knowledgeVersion: string;
  modeId: ModeId;
  mapId: string;
  terrain: MapTerrain;
  terrainConfirmed: boolean;
  terrainOverride: boolean;
  pool: PoolEntry[];
  lockedIds: string[];
}
export const PREFERENCES_KEY = 'bp-helper:global-team-preferences:v1';
export const REGION_KEY = 'bp-helper:active-region:v1';
export function preferenceKey(region: Region): string {
  return region === 'global' ? PREFERENCES_KEY : 'bp-helper:cn-team-preferences:v1';
}
export function parseRegion(value: string | null): Region {
  return value === 'cn' ? 'cn' : 'global';
}
export function loadRegionalPreferences(storage: Pick<Storage, 'getItem'>, packs: Readonly<Record<Region, KnowledgePack>>): Record<Region, Preferences> {
  return {
    global: parsePreferences(storage.getItem(preferenceKey('global')), packs.global) ?? defaultPreferences(packs.global),
    cn: parsePreferences(storage.getItem(preferenceKey('cn')), packs.cn) ?? defaultPreferences(packs.cn),
  };
}

export function reviewDate(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find(item => item.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function defaultPreferences(pack: KnowledgePack): Preferences {
  const map = pack.maps[0]!;
  return {
    knowledgeVersion: pack.context.knowledgeVersion, modeId: map.modeId, mapId: map.id, terrain: { ...map.terrain }, terrainConfirmed: false, terrainOverride: false,
    pool: pack.brawlers.map(brawler => ({ brawlerId: brawler.id, comfort: 'learning' })), lockedIds: [],
  };
}

const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const level = (value: unknown): value is 0 | 1 | 2 => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 2;
const comfort = (value: unknown): value is Comfort => value === 'learning' || value === 'comfortable' || value === 'practiced';
export function compatibleKnowledgeVersion(value: string, pack: KnowledgePack): boolean {
  return value === pack.context.knowledgeVersion
    || (pack.context.region === 'global' && pack.context.knowledgeVersion === 'global-reference-2026-10-12.1'
      && ['global-basics-2026-10-11.1', 'global-reference-2026-10-11.2', 'global-reference-2026-10-11.3', 'global-reference-2026-10-11.4'].includes(value))
    || (pack.context.region === 'cn' && pack.context.knowledgeVersion === 'cn-reference-2026-10-12.1' && value === 'cn-reference-2026-10-11.1');
}

export function parsePreferences(text: string | null, pack: KnowledgePack): Preferences | null {
  if (!text || text.length > 10_000) return null;
  let data: unknown;
  try { data = JSON.parse(text); } catch { return null; }
  if (!object(data)) return null;
  const compatibleStarter = ['global-basics-2026-10-11.1', 'global-reference-2026-10-11.2'].includes(String(data.knowledgeVersion))
    && compatibleKnowledgeVersion(String(data.knowledgeVersion), pack);
  const compatibleRoster = data.knowledgeVersion === 'global-reference-2026-10-11.3' && compatibleKnowledgeVersion(String(data.knowledgeVersion), pack);
  // The previous snapshot admitted the preloaded Vince. Remove only that reviewed ID.
  const removedIds = compatibleRoster ? ['16000110'] : [];
  if (!compatibleKnowledgeVersion(String(data.knowledgeVersion), pack)) return null;
  const map = pack.maps.find(candidate => candidate.id === data.mapId && candidate.modeId === data.modeId);
  if (!map || !object(data.terrain) || !level(data.terrain.openness) || !level(data.terrain.walls) || !level(data.terrain.bushes)
    || (!compatibleStarter && typeof data.terrainConfirmed !== 'boolean')
    || (!compatibleStarter && typeof data.terrainOverride !== 'boolean')
    || !Array.isArray(data.pool) || data.pool.length > pack.brawlers.length + removedIds.length || !Array.isArray(data.lockedIds) || data.lockedIds.length > lineupSize(map.modeId)) return null;
  const pool: PoolEntry[] = [];
  const seenIds = new Set<string>();
  for (const entry of data.pool) {
    if (!object(entry) || typeof entry.brawlerId !== 'string' || (!pack.brawlers.some(brawler => brawler.id === entry.brawlerId) && !removedIds.includes(entry.brawlerId))
      || !comfort(entry.comfort) || seenIds.has(entry.brawlerId)) return null;
    seenIds.add(entry.brawlerId);
    if (!removedIds.includes(entry.brawlerId)) pool.push({ brawlerId: entry.brawlerId, comfort: entry.comfort });
  }
  const lockedIds: string[] = [];
  const seenLockedIds = new Set<string>();
  for (const id of data.lockedIds) {
    if (typeof id !== 'string' || seenLockedIds.has(id) || !seenIds.has(id)) return null;
    seenLockedIds.add(id);
    if (!removedIds.includes(id)) lockedIds.push(id);
  }
  return {
    knowledgeVersion: pack.context.knowledgeVersion, modeId: map.modeId, mapId: map.id,
    terrain: compatibleStarter ? { ...map.terrain } : { openness: data.terrain.openness, walls: data.terrain.walls, bushes: data.terrain.bushes },
    terrainConfirmed: !compatibleStarter && data.terrainConfirmed === true,
    terrainOverride: !compatibleStarter && data.terrainOverride === true, pool, lockedIds,
  };
}
