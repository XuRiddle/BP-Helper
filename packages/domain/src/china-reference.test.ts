import { describe, expect, it } from 'vitest';
import { CN_ANNOUNCED_BRAWLERS, CN_MAP_CATALOG, CN_REFERENCE_PACK, RECOMMENDATION_MODE_IDS, lineupSize, GLOBAL_MAP_CATALOG, GLOBAL_REFERENCE_PACK,
  GLOBAL_STARTER_PACK, checkEvidence, findChinaCatalogMaps, recommendTeams } from './index.js';

const pack = CN_REFERENCE_PACK;
const base = { region: 'cn' as const, asOf: pack.checkedAt, modeId: pack.maps[0]!.modeId, mapId: pack.maps[0]!.id,
  pool: pack.brawlers.map(b => ({ brawlerId: b.id, comfort: 'learning' as const })), lockedIds: [] };

describe('China previous-release reference', () => {
  it('has independent context and explicitly records the reference origin and limits', () => {
    expect(pack.context.region).toBe('cn');
    for (const field of ['patchId', 'seasonId', 'rulesetId', 'knowledgeVersion'] as const) expect(pack.context[field]).not.toBe(GLOBAL_REFERENCE_PACK.context[field]);
    expect(pack.referenceBasis).toMatchObject({ originRegion: 'global', originKnowledgeVersion: GLOBAL_REFERENCE_PACK.context.knowledgeVersion, assumedReleaseLag: 1 });
    expect(pack.referenceBasis?.note).toContain('没有还原上一版数值');
    expect(pack.coverageNote).toContain('规则分不是胜率');
    expect(pack.modes).toHaveLength(11);
    expect(pack.maps).toHaveLength(185);
    expect(pack.brawlers).toHaveLength(107);
  });
  it('defers the latest announced maps and Hide & Seek without relabeling source status as China availability', () => {
    const excluded = ['15001329', '15001330', '15001331', '15001332', '15001333', '15001336'];
    for (const id of excluded) {
      expect(GLOBAL_REFERENCE_PACK.maps.some(map => map.id === id)).toBe(true);
      expect(pack.maps.some(map => map.id === id)).toBe(false);
      expect(findChinaCatalogMaps(id)).toEqual([]);
    }
    expect(CN_MAP_CATALOG.modes.some(mode => mode.id === '48000083')).toBe(false);
    expect(CN_MAP_CATALOG.referenceStatus).toBe('assumed-previous-release');
    expect(pack.maps.map(map => map.id).sort()).toEqual(CN_MAP_CATALOG.maps.filter(map => map.availability === 'source-enabled' && RECOMMENDATION_MODE_IDS[map.modeId]).map(map => map.id).sort());
    expect(findChinaCatalogMaps('硬石矿井')).toEqual(findChinaCatalogMaps(' HARD ROCK MINE '));
    expect(findChinaCatalogMaps('15000007', '48000002')).toHaveLength(0);
  });
  it('uses the China announcement for Cosmo while excluding unverified Vince and historical Buzz', () => {
    expect(pack.brawlers.find(b => b.id === '16000109')?.evidence.sourceIds).toContain('cn-official-store');
    expect(pack.brawlers.some(b => ['16000110', '16000088'].includes(b.id))).toBe(false);
    expect(CN_ANNOUNCED_BRAWLERS).toMatchObject([{ id: '16000110', region: 'cn', url: 'https://www.taptap.cn/app/192705' }]);
  });
  it('keeps derived evidence distinct and enforces its source permissions', () => {
    const evidence = [pack.strategyEvidence, ...pack.modes.map(m => m.evidence), ...pack.maps.map(m => m.evidence),
      ...pack.brawlers.flatMap(b => [b.evidence, ...b.mechanics.map(m => m.evidence)])];
    for (const entry of evidence) {
      expect(entry.review).toBe('assumption-reviewed');
      expect(entry.kind).toBe('original-rule');
      expect(checkEvidence(entry, pack.sources)).toBeNull();
    }
    const { referenceBasis: _basis, ...unlabelled } = pack;
    expect(recommendTeams(base, unlabelled)).toMatchObject({ status: 'blocked', code: 'knowledge' });
    const noPermission = { ...pack, sources: pack.sources.map(source => source.id === 'cn-reference-policy' ? { ...source, rightsStatus: 'permission-pending' as const } : source) };
    expect(recommendTeams(base, noPermission)).toMatchObject({ status: 'blocked', code: 'knowledge' });
  });
  it('continues to reject a pack from the other server', () => {
    expect(recommendTeams(base, GLOBAL_REFERENCE_PACK)).toMatchObject({ status: 'blocked', code: 'region' });
    expect(recommendTeams({ ...base, region: 'global' }, pack)).toMatchObject({ status: 'blocked', code: 'region' });
  });
  it('supports every reference layout, automatically uses its features and preserves fixed teammates', () => {
    const pool = base.pool.filter(entry => GLOBAL_STARTER_PACK.brawlers.some(b => b.id === entry.brawlerId));
    for (const map of pack.maps) {
      const result = recommendTeams({ ...base, mapId: map.id, modeId: map.modeId, pool, lockedIds: ['16000001'] }, pack);
      if (result.status !== 'ok') throw Error(result.message);
      expect(result.evaluatedCount).toBe(lineupSize(map.modeId) === 5 ? 330 : 55);
      for (const team of result.teams) {
        expect(team.members.map(member => member.brawler.id)).toContain('16000001');
        expect(team.risks[0]).toContain('国服前一版参考估算');
        expect(team.sourceIds).toContain('cn-reference-policy');
      }
    }
  });
  it('evaluates the full reference pool deterministically and supports one, two and three fixed slots', () => {
    const all = recommendTeams(base, pack);
    expect(all).toEqual(recommendTeams(base, pack));
    expect(all).toMatchObject({ status: 'ok', evaluatedCount: 198485, context: pack.context });
    for (const [lockedIds, count] of [[['16000001'], 5565], [['16000001', '16000004'], 105], [['16000001', '16000004', '16000013'], 1]] as const) {
      const result = recommendTeams({ ...base, lockedIds }, pack);
      if (result.status !== 'ok') throw Error(result.message);
      expect(result.evaluatedCount).toBe(count);
      for (const team of result.teams) for (const id of lockedIds) expect(team.members.some(member => member.brawler.id === id)).toBe(true);
    }
  });
  it('does not overwrite global contexts, objects or source reviews', () => {
    expect(GLOBAL_REFERENCE_PACK.referenceBasis).toBeUndefined();
    expect(GLOBAL_REFERENCE_PACK.maps).toHaveLength(194);
    expect(GLOBAL_REFERENCE_PACK.brawlers.every(b => b.evidence.review === 'source-checked')).toBe(true);
    expect(pack.maps[0]).not.toBe(GLOBAL_REFERENCE_PACK.maps[0]);
    expect(pack.maps[0]!.profile).not.toBe(GLOBAL_REFERENCE_PACK.maps[0]!.profile);
    expect(CN_MAP_CATALOG.maps[0]).not.toBe(GLOBAL_MAP_CATALOG.maps.find(m => m.id === CN_MAP_CATALOG.maps[0]!.id));
  });
});
