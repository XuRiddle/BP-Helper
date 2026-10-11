import { describe, expect, it } from 'vitest';
import {
  GLOBAL_MAP_CATALOG, GLOBAL_REFERENCE_PACK, GLOBAL_STARTER_PACK, MAP_TEAM_RESEARCH,
  CORE_MODE_IDS, RECOMMENDATION_MODE_IDS, lineupSize, REGION_RELEASES, findCatalogMaps, mapTeamResearch, recommendTeams,
} from './index.js';

const pack = GLOBAL_REFERENCE_PACK;
const base = { region: 'global' as const, pool: pack.brawlers.map(brawler => ({ brawlerId: brawler.id, comfort: 'learning' as const })), lockedIds: [], asOf: pack.checkedAt };

describe('source snapshot and expanded map coverage', () => {
  it('retains every source-enabled ID and separates directory discrepancies and homonymous layouts', () => {
    expect(GLOBAL_MAP_CATALOG.sourceMapCount).toBe(1300);
    expect(GLOBAL_MAP_CATALOG.sourceModeCount).toBe(70);
    expect(GLOBAL_MAP_CATALOG.modes).toHaveLength(76);
    expect(findCatalogMaps('', undefined, 'source-enabled')).toHaveLength(462);
    expect(findCatalogMaps('', undefined, 'directory-only')).toHaveLength(6);
    expect(new Set(GLOBAL_MAP_CATALOG.maps.map(map => map.id)).size).toBe(GLOBAL_MAP_CATALOG.maps.length);
    for (const map of GLOBAL_MAP_CATALOG.maps) {
      expect(GLOBAL_MAP_CATALOG.modes.some(mode => mode.id === map.modeId)).toBe(true);
      expect(map.chineseName).toBeTruthy();
      expect(Object.keys(map).sort()).toEqual(['availability', 'chineseName', 'id', 'layoutVersion', 'modeId', 'name']);
    }
    const hardRock = findCatalogMaps('Hard Rock Mine');
    expect(hardRock.length).toBeGreaterThan(1);
    expect(hardRock.some(map => map.id === '15000007')).toBe(true);
    expect(hardRock.some(map => map.id === '15001319')).toBe(true);
    expect(hardRock.some(map => map.id === '15000780')).toBe(false); // Source marks this older layout disabled.
    expect(GLOBAL_MAP_CATALOG.rotationStatus).toBe('unavailable');
  });
  it('searches Chinese, case-insensitive English and IDs without mixing modes or status', () => {
    expect(findCatalogMaps(' 硬石矿井 ')).toEqual(findCatalogMaps('hard rock mine'));
    expect(findCatalogMaps('15000007').map(map => map.id)).toEqual(['15000007']);
    expect(findCatalogMaps('15000007', '48000002')).toHaveLength(0);
    expect(findCatalogMaps('no-such-map')).toHaveLength(0);
    expect(findCatalogMaps('', '48000017')).toHaveLength(20);
  });
  it('preserves the six original modes and expands to eleven modes with 194 exact map identities', () => {
    const eligible = GLOBAL_MAP_CATALOG.maps.filter(map => map.availability === 'source-enabled' && RECOMMENDATION_MODE_IDS[map.modeId]);
    expect(pack.modes).toHaveLength(11);
    expect(pack.maps).toHaveLength(194);
    expect(pack.maps.filter(map => Object.values(CORE_MODE_IDS).includes(map.modeId))).toHaveLength(140);
    expect(pack.maps.map(map => map.id).sort()).toEqual(eligible.map(map => map.id).sort());
    expect(pack.maps.filter(map => map.terrainReview === 'layout-derived')).toHaveLength(194);
    expect(pack.maps[0]?.id).toBe(GLOBAL_STARTER_PACK.maps[0]?.id);
    expect(REGION_RELEASES.cn.seasonStatus).toContain('用户提供');
    expect(recommendTeams({ ...base, region: 'cn', modeId: 'gem-grab', mapId: '15000007' }, pack)).toMatchObject({ status: 'blocked', code: 'region' });
  });
  it('uses built-in analysis on every covered layout without asking players to guess terrain', () => {
    for (const map of pack.maps) {
      const input = { ...base, pool: base.pool.filter(entry => GLOBAL_STARTER_PACK.brawlers.some(b => b.id === entry.brawlerId)), mapId: map.id, modeId: map.modeId };
      const result = recommendTeams(input, pack);
      expect(result.status).toBe('ok');
      expect(result).toEqual(recommendTeams(input, pack));
      if (result.status !== 'ok') throw Error(result.message);
      expect(result.evaluatedCount).toBe(lineupSize(map.modeId) === 5 ? 792 : 220);
      for (const team of result.teams) expect(new Set(team.members.map(member => member.brawler.id)).size).toBe(lineupSize(map.modeId));
    }
  });
  it('continues to block a genuinely missing layout until terrain is explicitly confirmed', () => {
    const missing = structuredClone(pack);
    missing.maps[0]!.terrainReview = 'player-required';
    const input = { ...base, modeId: missing.maps[0]!.modeId, mapId: missing.maps[0]!.id };
    expect(recommendTeams(input, missing)).toMatchObject({ status: 'blocked', code: 'request' });
    expect(recommendTeams({ ...input, terrain: missing.maps[0]!.terrain }, missing)).toMatchObject({ status: 'blocked', code: 'request' });
    expect(recommendTeams({ ...input, terrainConfirmed: true }, missing)).toMatchObject({ status: 'blocked', code: 'request' });
  });
  it.each(['bounty', 'hot-zone', 'knockout'] as const)('uses a distinct goal and plan for %s rather than falling through to Heist', modeId => {
    const map = pack.maps.find(map => map.modeId === modeId)!;
    const result = recommendTeams({ ...base, modeId, mapId: map.id, terrain: map.terrain, terrainConfirmed: true }, pack);
    if (result.status !== 'ok') throw Error(result.message);
    expect(result.teams[0]?.plan).not.toContain('金库');
    expect(result.teams[0]?.breakdown.find(part => part.label === '模式目标')?.explanation).not.toContain('金库');
    expect(result.teams[0]?.sourceIds).toContain('official-mode-rules');
  });
});

describe('external team references', () => {
  it('contains only nine small checked examples with unique members, links and explicit incomplete statistics', () => {
    expect(MAP_TEAM_RESEARCH).toHaveLength(9);
    for (const research of MAP_TEAM_RESEARCH) {
      expect(new Set(research.observedTeam).size).toBe(3);
      expect(research.url).toMatch(/^https:\/\/brawltime\.ninja\/tier-list\/mode\//);
      expect(research.teamBattles).toBeNull();
      expect(research.window).toBeNull();
      expect(research.mapBinding).toBe('name-only');
      expect(research).not.toHaveProperty('winRate');
    }
    expect(mapTeamResearch('15000007')?.mapName).toBe('Hard Rock Mine');
    expect(mapTeamResearch('15001319')?.mapBinding).toBe('name-only');
    expect(mapTeamResearch('15000780')).toBeUndefined();
    expect(mapTeamResearch('unknown')).toBeUndefined();
    expect(pack.strategyEvidence.sourceIds).not.toContain('ninja-team-reference');
  });
});
