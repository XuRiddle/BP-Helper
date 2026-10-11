import { describe, expect, it } from 'vitest';
import { ANNOUNCED_BRAWLERS, GLOBAL_BRAWLER_CATALOG, GLOBAL_REFERENCE_PACK as pack, lineupSize, checkEvidence, recommendTeams, type TeamRequest } from './index.js';
import profiles from './data/global-map-profiles.json';

const request: TeamRequest = { region: 'global', asOf: pack.checkedAt, modeId: 'gem-grab', mapId: '15000007',
  pool: pack.brawlers.map(b => ({ brawlerId: b.id, comfort: 'learning' })), lockedIds: [] };
const success = (override: Partial<TeamRequest> = {}) => {
  const result = recommendTeams({ ...request, ...override }, pack);
  if (result.status !== 'ok') throw Error(result.message);
  return result;
};

describe('full roster and source-derived map knowledge', () => {
  it('includes 107 reference heroes and separates release-unverified preload from retired heroes', () => {
    expect(GLOBAL_BRAWLER_CATALOG.brawlers).toHaveLength(109);
    expect(pack.brawlers).toHaveLength(107);
    expect(new Set(pack.brawlers.map(b => b.id)).size).toBe(107);
    expect(GLOBAL_BRAWLER_CATALOG.brawlers.filter(b => b.status === 'unavailable').map(b => b.id)).toEqual(['16000088']);
    expect(ANNOUNCED_BRAWLERS).toHaveLength(1);
    expect(ANNOUNCED_BRAWLERS[0]).toMatchObject({ id: '16000110', name: 'Vince', region: 'global' });
    const announced = GLOBAL_BRAWLER_CATALOG.brawlers.find(b => b.id === '16000110')!;
    expect(announced.status).toBe('announced');
    expect(announced.upstream).toEqual({ released: true, disabled: false });
    expect(announced.releaseReview?.url).toMatch(/^https:\/\/supercell.com\//);
    expect(pack.brawlers.some(b => b.id === '16000088')).toBe(false);
    for (const b of GLOBAL_BRAWLER_CATALOG.brawlers) expect(b.chineseName).toBeTruthy();
    for (const b of pack.brawlers) {
      expect(b.profile?.generatedAt).toBe('2026-10-03T16:59:28.000Z');
      expect(checkEvidence(b.evidence, pack.sources)).toBeNull();
    }
    for (const id of ['16000107', '16000108', '16000109']) expect(pack.brawlers.some(b => b.id === id)).toBe(true);
    expect(pack.brawlers.some(b => b.id === '16000110')).toBe(false);
    expect(recommendTeams({ ...request, pool: [...request.pool, { brawlerId: '16000088', comfort: 'learning' }] }, pack)).toMatchObject({ status: 'blocked', code: 'pool' });
    expect(recommendTeams({ ...request, pool: [{ brawlerId: '16000110', comfort: 'learning' }, ...request.pool.slice(0, 2)] }, pack)).toMatchObject({ status: 'blocked', code: 'pool' });
  });
  it('models individual primary capabilities rather than treating an entire class identically', () => {
    const hero = (id: string) => pack.brawlers.find(b => b.id === id)!;
    expect(hero('16000004').profile).toMatchObject({ ricochet: true, indirect: false });
    expect(hero('16000006').profile?.indirect).toBe(true);
    expect(hero('16000007').profile).toMatchObject({ summon: true, ricochet: false });
    expect(hero('16000086').profile).toMatchObject({ range: 'short', wallPass: true, waterWalk: true });
    expect(hero('16000015').profile?.range).toBe('long');
    expect(hero('16000002').profile?.range).toBe('short');
    expect(hero('16000023').profile).toMatchObject({ range: 'long', distanceDamage: 'falloff' });
    expect(hero('16000015').profile?.distanceDamage).toBe('growth');
    for (const id of ['16000052', '16000058', '16000084', '16000094']) expect(hero(id).profile).toMatchObject({ summon: false, multiForm: true });
    expect(pack.brawlers.filter(b => b.role === 'controller').length).toBeGreaterThan(1);
    expect(pack.brawlers.some(b => b.role === 'assassin')).toBe(true);
  });
  it('keeps exact layout identity, geometry bounds, special-entity gaps and input hashes', () => {
    expect(profiles.provenance).toHaveLength(3);
    for (const source of profiles.provenance) expect(source.sha256).toMatch(/^[a-f0-9]{64}$/);
    for (const map of pack.maps) {
      expect(map.terrainReview).toBe('layout-derived');
      const p = map.profile!;
      expect(p.width).toBe(lineupSize(map.modeId) === 5 ? 60 : 21); expect(p.height).toBe(lineupSize(map.modeId) === 5 ? 60 : 33);
      expect(p.layoutHash).toMatch(/^[a-f0-9]{64}$/);
      expect(p.tags.length).toBeGreaterThanOrEqual(2);
      expect(p.tactics.length).toBeGreaterThan(0);
      for (const value of [p.wallsPercent, p.waterPercent, p.bushesPercent, p.largestBushPercent, p.chokePercent, ...p.laneOpenness]) {
        expect(value).toBeGreaterThanOrEqual(0); expect(value).toBeLessThanOrEqual(100);
      }
      // Independently rounding each percentage to an integer can introduce one percentage point.
      expect(Math.abs(p.breakableWallsPercent + p.permanentWallsPercent - p.wallsPercent)).toBeLessThanOrEqual(1);
      expect(checkEvidence(map.evidence, pack.sources)).toBeNull();
    }
    const map = (id: string) => pack.maps.find(m => m.id === id)!;
    expect(map('15000007').profile?.layoutHash).toBe(map('15001319').profile?.layoutHash);
    expect(map('15000019').profile!.waterPercent).toBeGreaterThan(0);
    expect(map('15000300').profile?.zoneCount).toBe(1);
    expect(map('15000293').profile?.zoneCount).toBe(2);
    expect(pack.maps.some(m => m.profile!.unknownCodes.length > 0)).toBe(true);
    expect(map('15000050').profile!.bushesPercent).toBeGreaterThan(map('15000005').profile!.bushesPercent);
  });
  it('evaluates every full-roster triple, keeps score explanations consistent and is order independent', () => {
    const result = success();
    expect(result.evaluatedCount).toBe(198485);
    expect(result.teams).toHaveLength(3);
    expect(result).toEqual(success({ pool: [...request.pool].reverse() }));
    for (const team of result.teams) {
      expect(team.breakdown.reduce((sum, part) => sum + part.points, 0)).toBe(team.score);
      expect(team.sourceIds).toContain('game-layout-capabilities');
      expect(new Set(team.members.map(m => m.brawler.id)).size).toBe(3);
    }
    for (let i = 0; i < result.teams.length; i++) for (let j = i + 1; j < result.teams.length; j++) {
      expect(result.teams[i]!.members.filter(a => result.teams[j]!.members.some(b => a.brawler.id === b.brawler.id)).length).toBeLessThanOrEqual(1);
    }
    expect(result.teams[0]!.members.some(a => result.teams.every(team => team.members.some(b => b.brawler.id === a.brawler.id)))).toBe(false);
  });
  it.each([[1, 5565], [2, 105], [3, 1]])('preserves %i new-roster fixed heroes across %i eligible triples', (n, count) => {
    const lockedIds = ['16000108', '16000107', '16000109'].slice(0, n);
    const result = success({ lockedIds });
    expect(result.evaluatedCount).toBe(count);
    for (const team of result.teams) expect(lockedIds.every(id => team.members.some(m => m.brawler.id === id))).toBe(true);
  });
  it('responds to map-specific geometry even within the same mode and no longer routes every setup through Jessie', () => {
    const first = success({ modeId: 'brawl-ball', mapId: '15000050' });
    const second = success({ modeId: 'brawl-ball', mapId: '15000051' });
    expect(first.teams[0]!.id).not.toBe(second.teams[0]!.id);
    const open = success({ modeId: 'bounty', mapId: '15000005' });
    expect(open.teams.some(team => team.members.every(member => member.brawler.id !== '16000007'))).toBe(true);
    expect(first.teams[0]!.breakdown.find(p => p.label === '地图条件')?.explanation).toContain('主攻击');
  });
  it('keeps the best full enumeration score equal to independently evaluated fixed triples', () => {
    const pool = ['16000004', '16000007', '16000015', '16000023', '16000052', '16000108'].map(brawlerId => ({ brawlerId, comfort: 'learning' as const }));
    const result = success({ pool });
    const fixedScores = [];
    for (let i = 0; i < pool.length - 2; i++) for (let j = i + 1; j < pool.length - 1; j++) for (let k = j + 1; k < pool.length; k++) {
      fixedScores.push(success({ pool, lockedIds: [pool[i]!.brawlerId, pool[j]!.brawlerId, pool[k]!.brawlerId] }).teams[0]!.score);
    }
    expect(result.evaluatedCount).toBe(20);
    expect(result.teams[0]!.score).toBe(Math.max(...fixedScores));
  });
});
