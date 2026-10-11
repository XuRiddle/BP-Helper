import { describe, expect, it } from 'vitest';
import { CN_REFERENCE_PACK, GLOBAL_REFERENCE_PACK, GLOBAL_STARTER_PACK, recommendTeams } from '@bp-helper/domain';
import { defaultPreferences, loadRegionalPreferences, parsePreferences, parseRegion, preferenceKey, PREFERENCES_KEY, reviewDate } from './preferences';

const pack = GLOBAL_STARTER_PACK;
const defaults = defaultPreferences(pack);

describe('local preferences', () => {
  it('keeps regional storage, fixed slots and familiarity independent without changing the existing global key', () => {
    const china = { ...defaultPreferences(CN_REFERENCE_PACK), pool: [{ brawlerId: '16000108', comfort: 'practiced' as const }, { brawlerId: '16000001', comfort: 'comfortable' as const }, { brawlerId: '16000004', comfort: 'learning' as const }], lockedIds: ['16000108'] };
    const global = { ...defaults, lockedIds: ['16000001'] };
    const storage = new Map([[preferenceKey('global'), JSON.stringify(global)], [preferenceKey('cn'), JSON.stringify(china)]]);
    const loaded = loadRegionalPreferences({ getItem: key => storage.get(key) ?? null }, { global: GLOBAL_REFERENCE_PACK, cn: CN_REFERENCE_PACK });
    expect(preferenceKey('global')).toBe(PREFERENCES_KEY);
    expect(preferenceKey('cn')).not.toBe(PREFERENCES_KEY);
    expect(loaded.cn).toEqual(china);
    expect(loaded.global.pool).toEqual(global.pool);
    expect(loaded.global.lockedIds).toEqual(['16000001']);
    expect(parsePreferences(JSON.stringify(china), GLOBAL_REFERENCE_PACK)).toBeNull();
    expect(parsePreferences(JSON.stringify(loaded.global), CN_REFERENCE_PACK)).toBeNull();
  });
  it('restores only valid region selections and creates a reference pool for an unused server', () => {
    expect(parseRegion('cn')).toBe('cn');
    for (const value of [null, 'global', 'unknown', 'CN']) expect(parseRegion(value)).toBe('global');
    const loaded = loadRegionalPreferences({ getItem: () => null }, { global: GLOBAL_REFERENCE_PACK, cn: CN_REFERENCE_PACK });
    expect(loaded.cn).toEqual(defaultPreferences(CN_REFERENCE_PACK));
    expect(loaded.global).toEqual(defaultPreferences(GLOBAL_REFERENCE_PACK));
  });
  it('uses the same Shanghai calendar as the knowledge review dates around midnight', () => {
    expect(reviewDate(new Date('2026-10-10T19:00:00Z'))).toBe('2026-10-11');
    expect(reviewDate(new Date('2026-10-10T15:59:59Z'))).toBe('2026-10-10');
  });
  it('round-trips local settings and permits an intentionally empty pool', () => {
    expect(parsePreferences(JSON.stringify(defaults), pack)).toEqual(defaults);
    expect(parsePreferences(JSON.stringify({ ...defaults, pool: [], lockedIds: [] }), pack)?.pool).toEqual([]);
  });
  it('preserves the starter hero pool, familiarity and fixed teammates during the explicit catalog upgrade', () => {
    const { terrainConfirmed: _oldField, ...legacy } = { ...defaults, lockedIds: ['16000001'], pool: defaults.pool.map(entry => ({ ...entry, comfort: 'practiced' as const })) };
    const loaded = parsePreferences(JSON.stringify(legacy), GLOBAL_REFERENCE_PACK)!;
    expect(loaded.knowledgeVersion).toBe(GLOBAL_REFERENCE_PACK.context.knowledgeVersion);
    expect(loaded.pool).toEqual(legacy.pool);
    expect(loaded.lockedIds).toEqual(legacy.lockedIds);
    expect(loaded.terrain).toEqual(GLOBAL_REFERENCE_PACK.maps.find(map => map.id === legacy.mapId)!.terrain);
    expect(loaded.terrainConfirmed).toBe(false);
    expect(loaded.terrainOverride).toBe(false);
  });
  it('round-trips an explicit terrain override and rejects malformed confirmation flags', () => {
    const expanded = defaultPreferences(GLOBAL_REFERENCE_PACK);
    const map = GLOBAL_REFERENCE_PACK.maps.find(map => map.id === '15000300')!;
    const settings = { ...expanded, modeId: map.modeId, mapId: map.id, terrain: { openness: 0 as const, walls: 2 as const, bushes: 2 as const }, terrainOverride: true, terrainConfirmed: true };
    const loaded = parsePreferences(JSON.stringify(settings), GLOBAL_REFERENCE_PACK)!;
    expect(loaded).toEqual(settings);
    expect(recommendTeams({ ...loaded, region: 'global', asOf: GLOBAL_REFERENCE_PACK.checkedAt }, GLOBAL_REFERENCE_PACK).status).toBe('ok');
    expect(parsePreferences(JSON.stringify({ ...settings, terrainConfirmed: 'true' }), GLOBAL_REFERENCE_PACK)).toBeNull();
    expect(parsePreferences(JSON.stringify({ ...settings, terrainOverride: 'false' }), GLOBAL_REFERENCE_PACK)).toBeNull();
  });
  it('migrates the previous 12-hero pack without granting ownership of additional heroes', () => {
    const previous = { ...defaults, knowledgeVersion: 'global-reference-2026-10-11.2', lockedIds: ['16000007'], terrainConfirmed: true };
    const loaded = parsePreferences(JSON.stringify(previous), GLOBAL_REFERENCE_PACK)!;
    expect(loaded.pool).toEqual(previous.pool);
    expect(loaded.lockedIds).toEqual(previous.lockedIds);
    expect(loaded.pool).toHaveLength(12);
    expect(loaded.terrainOverride).toBe(false);
    const full = defaultPreferences(GLOBAL_REFERENCE_PACK);
    expect(full.pool).toHaveLength(107);
    expect(parsePreferences(JSON.stringify(full), GLOBAL_REFERENCE_PACK)).toEqual(full);
  });
  it('removes only the reviewed preloaded hero during a roster correction while preserving other choices', () => {
    const defaults = defaultPreferences(GLOBAL_REFERENCE_PACK);
    const previous = { ...defaults, knowledgeVersion: 'global-reference-2026-10-11.3', terrainOverride: true,
      pool: [{ brawlerId: '16000110', comfort: 'practiced' as const }, { brawlerId: '16000108', comfort: 'comfortable' as const }], lockedIds: ['16000110', '16000108'] };
    const loaded = parsePreferences(JSON.stringify(previous), GLOBAL_REFERENCE_PACK)!;
    expect(loaded.pool).toEqual([{ brawlerId: '16000108', comfort: 'comfortable' }]);
    expect(loaded.lockedIds).toEqual(['16000108']);
    expect(loaded.terrainOverride).toBe(true);
    expect(parsePreferences(JSON.stringify({ ...previous, pool: [...previous.pool, { brawlerId: 'unknown', comfort: 'learning' }] }), GLOBAL_REFERENCE_PACK)).toBeNull();
    expect(parsePreferences(JSON.stringify({ ...previous, lockedIds: ['16000110', '16000110'] }), GLOBAL_REFERENCE_PACK)).toBeNull();
  });
  it.each([null, '', '{broken', 'x'.repeat(10_001), 'null', '[]'])('ignores malformed or excessive storage', value => {
    expect(parsePreferences(value, pack)).toBeNull();
  });
  it.each([
    { knowledgeVersion: 'obsolete' }, { modeId: 'heist' }, { mapId: 'unknown' },
    { terrain: { openness: '1', walls: 0, bushes: 0 } }, { terrain: { openness: 1, walls: -1, bushes: 0 } },
    { pool: [...defaults.pool, defaults.pool[0]] }, { pool: [{ brawlerId: 'unknown', comfort: 'learning' }] },
    { pool: [{ brawlerId: defaults.pool[0]!.brawlerId, comfort: 'invalid' }] },
    { lockedIds: ['unknown'] }, { lockedIds: ['16000000', '16000000'] },
    { lockedIds: defaults.pool.slice(0, 4).map(entry => entry.brawlerId) },
  ])('does not load stale, cross-mode or invalid hero data', override => {
    expect(parsePreferences(JSON.stringify({ ...defaults, ...override }), pack)).toBeNull();
  });
});
