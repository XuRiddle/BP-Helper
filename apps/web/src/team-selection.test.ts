import { describe, expect, it } from 'vitest';
import { GLOBAL_REFERENCE_PACK as pack, recommendTeams } from '@bp-helper/domain';
import { defaultPreferences, parsePreferences } from './preferences';
import { restorePool, setAvailable, setLocked } from './team-selection';

const defaults = defaultPreferences(pack);
describe('hero card and teammate selection', () => {
  it('fixes an unavailable teammate in one action and produces a usable, persistent pool', () => {
    const unavailable = setAvailable(defaults, pack, '16000001', false);
    const fixed = setLocked(unavailable, pack, '16000001', true);
    expect(fixed.lockedIds).toEqual(['16000001']);
    expect(parsePreferences(JSON.stringify(fixed), pack)).toEqual(fixed);
    const result = recommendTeams({ ...fixed, region: 'global', asOf: pack.checkedAt }, pack);
    expect(result.status).toBe('ok');
    if (result.status === 'ok') expect(result.teams.every(team => team.members.some(member => member.brawler.id === '16000001'))).toBe(true);
    expect(defaults.lockedIds).toEqual([]);
  });
  it('cannot reserve a fourth teammate or duplicate a teammate on repeated actions', () => {
    const fixed = ['16000000', '16000001', '16000002'].reduce((state, id) => setLocked(state, pack, id, true), defaults);
    expect(setLocked(fixed, pack, '16000003', true)).toBe(fixed);
    expect(setLocked(fixed, pack, '16000001', true)).toBe(fixed);
    expect(parsePreferences(JSON.stringify(fixed), pack)).toEqual(fixed);
    expect(setLocked(setLocked(fixed, pack, '16000001', false), pack, '16000003', true).lockedIds).toEqual(['16000000', '16000002', '16000003']);
  });
  it('removes unavailable fixed heroes atomically and rejects heroes outside the scoring pack', () => {
    const fixed = setLocked(defaults, pack, '16000001', true);
    const removed = setAvailable(fixed, pack, '16000001', false);
    expect(removed.lockedIds).toEqual([]);
    expect(removed.pool.some(entry => entry.brawlerId === '16000001')).toBe(false);
    expect(parsePreferences(JSON.stringify(removed), pack)).toEqual(removed);
    expect(setAvailable(defaults, pack, '16000088', true)).toBe(defaults);
    expect(setLocked(defaults, pack, '16000088', true)).toBe(defaults);
  });
  it('restores missing heroes without erasing saved familiarity or teammates', () => {
    const familiar = { ...defaults, pool: [{ brawlerId: '16000001', comfort: 'practiced' as const }], lockedIds: ['16000001'] };
    const restored = restorePool(familiar, pack);
    expect(restored.pool.length).toBe(pack.brawlers.length);
    expect(restored.pool.find(entry => entry.brawlerId === '16000001')?.comfort).toBe('practiced');
    expect(restored.lockedIds).toEqual(['16000001']);
    expect(setAvailable(restored, pack, '16000001', true).pool).toEqual(restored.pool);
    expect(parsePreferences(JSON.stringify(restored), pack)).toEqual(restored);
  });
});
