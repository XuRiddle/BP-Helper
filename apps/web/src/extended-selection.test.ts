import { describe, expect, it } from 'vitest';
import { CN_REFERENCE_PACK, GLOBAL_REFERENCE_PACK, defaultRankedDraft } from '@bp-helper/domain';
import { defaultPreferences, parsePreferences } from './preferences';
import { parseRankedDraft } from './ranked-preferences';
import { moveDuelHero, selectLineupMap, setLocked } from './team-selection';

describe('lineup format and compatible settings upgrades', () => {
  it('allows five fixed teammates and retains the first three when changing format', () => {
    const pack = GLOBAL_REFERENCE_PACK, five = pack.maps.find(m => m.modeId === 'brawl-ball-5v5')!;
    let value = selectLineupMap(defaultPreferences(pack), five);
    for (const b of pack.brawlers.slice(0, 6)) value = setLocked(value, pack, b.id, true);
    expect(value.lockedIds).toHaveLength(5);
    expect(parsePreferences(JSON.stringify(value), pack)).toEqual(value);
    const three = selectLineupMap(value, pack.maps[0]!);
    expect(three.lockedIds).toEqual(value.lockedIds.slice(0, 3));
    expect(three.pool).toEqual(value.pool);
  });
  it('reorders personal duel picks, guards end positions and leaves team modes untouched', () => {
    const pack = GLOBAL_REFERENCE_PACK, duel = pack.maps.find(m => m.modeId === 'duels')!;
    const ids = pack.brawlers.slice(0, 3).map(b => b.id);
    const value = { ...selectLineupMap(defaultPreferences(pack), duel), lockedIds: ids };
    expect(moveDuelHero(value, ids[0]!, -1)).toBe(value);
    expect(moveDuelHero(value, ids[2]!, 1)).toBe(value);
    const moved = moveDuelHero(value, ids[0]!, 1);
    expect(moved.lockedIds).toEqual([ids[1], ids[0], ids[2]]);
    expect(parsePreferences(JSON.stringify(moved), pack)).toEqual(moved);
    const team = { ...value, modeId: 'gem-grab' as const };
    expect(moveDuelHero(team, ids[0]!, 1)).toBe(team);
  });
  it.each([
    [GLOBAL_REFERENCE_PACK, 'global-reference-2026-10-11.4'], [CN_REFERENCE_PACK, 'cn-reference-2026-10-11.1'],
  ] as const)('preserves previously saved map, pool, comfort, locks and draft for %s', (pack, previousVersion) => {
    const defaults = defaultPreferences(pack);
    const previous = { ...defaults, knowledgeVersion: previousVersion, pool: [{ brawlerId: '16000001', comfort: 'practiced' }], lockedIds: ['16000001'], terrainOverride: true };
    expect(parsePreferences(JSON.stringify(previous), pack)).toEqual({ ...previous, knowledgeVersion: pack.context.knowledgeVersion });
    const draft = { ...defaultRankedDraft(pack), phase: 'pick', picks: ['16000001', '16000004', null, null, null, null], knowledgeVersion: previousVersion };
    expect(parseRankedDraft(JSON.stringify(draft), pack)).toEqual({ ...draft, knowledgeVersion: pack.context.knowledgeVersion });
    expect(parseRankedDraft(JSON.stringify({ ...draft, knowledgeVersion: 'unknown' }), pack)).toBeNull();
    expect(parseRankedDraft(JSON.stringify({ ...draft, mapId: pack.maps.find(m => m.modeId === 'duels')!.id }), pack)).toBeNull();
  });
});
