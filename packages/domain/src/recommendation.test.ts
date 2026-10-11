import { describe, expect, it } from 'vitest';
import { GLOBAL_STARTER_PACK, canUseSource, checkEvidence, recommendTeams, type KnowledgePack, type PoolEntry, type TeamRequest } from './index.js';

const pack = GLOBAL_STARTER_PACK;
const pool = pack.brawlers.map(brawler => ({ brawlerId: brawler.id, comfort: 'learning' as const }));
const request: TeamRequest = { region: 'global', modeId: 'gem-grab', mapId: '15000007', pool, lockedIds: [], asOf: '2026-10-11' };
const success = (input: TeamRequest = request, knowledge: KnowledgePack = pack) => {
  const result = recommendTeams(input, knowledge);
  expect(result.status).toBe('ok');
  if (result.status !== 'ok') throw new Error(result.message);
  return result;
};
const freeze = (value: unknown): void => {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) return;
  Object.freeze(value);
  Object.values(value).forEach(freeze);
};

describe('ordinary 3v3 recommendation', () => {
  it('enumerates 220 distinct legal triples, ranks them and keeps every member in the pool', () => {
    const result = success();
    expect(result.evaluatedCount).toBe(220);
    expect(result.teams).toHaveLength(3);
    expect(new Set(result.teams.map(team => team.id)).size).toBe(3);
    expect(new Set(result.teams.map(team => team.members.map(member => member.brawler.role).sort().join('/'))).size).toBe(3);
    for (const team of result.teams) {
      expect(new Set(team.members.map(member => member.brawler.id)).size).toBe(3);
      expect(team.members.every(member => pool.some(entry => entry.brawlerId === member.brawler.id))).toBe(true);
      expect(team.breakdown.reduce((sum, part) => sum + part.points, 0)).toBe(team.score);
      expect(team.sourceIds.every(id => pack.sources.some(source => source.id === id))).toBe(true);
      expect(team.risks.length).toBeGreaterThan(0);
    }
    expect(result.teams.map(team => team.score)).toEqual([...result.teams.map(team => team.score)].sort((a, b) => b - a));
    expect(result.context).toEqual(pack.context);
  });

  it.each([[1, 55], [2, 10], [3, 1]])('keeps %i fixed teammates in all %i eligible combinations', (lockedCount, expectedCount) => {
    const lockedIds = pool.slice(0, lockedCount).map(entry => entry.brawlerId);
    const result = success({ ...request, lockedIds });
    expect(result.evaluatedCount).toBe(expectedCount);
    for (const team of result.teams) expect(lockedIds.every(id => team.members.some(member => member.brawler.id === id))).toBe(true);
  });

  it('is deterministic across reordered input and does not mutate frozen inputs', () => {
    const input = structuredClone(request);
    const knowledge = structuredClone(pack);
    freeze(input); freeze(knowledge);
    const snapshot = JSON.stringify({ input, knowledge });
    const first = success(input, knowledge);
    expect(success({ ...input, pool: [...input.pool].reverse() }, knowledge)).toEqual(first);
    expect(success(input, { ...knowledge, brawlers: [...knowledge.brawlers].reverse() })).toEqual(first);
    expect(JSON.stringify({ input, knowledge })).toBe(snapshot);
  });

  it('changes the relative preference when an open map becomes covered', () => {
    const limitedPool = pool.filter(entry => ['16000001', '16000002', '16000003', '16000006'].includes(entry.brawlerId));
    const base = { ...request, modeId: 'heist' as const, mapId: '15000019', pool: limitedPool, limit: 4 };
    const open = success({ ...base, terrain: { openness: 2, walls: 0, bushes: 0 } });
    const covered = success({ ...base, terrain: { openness: 0, walls: 2, bushes: 2 } });
    expect(open.teams[0]!.members.some(member => member.brawler.id === '16000003')).toBe(true);
    expect(covered.teams[0]!.members.some(member => member.brawler.id === '16000002')).toBe(true);
    expect(open.teams[0]!.id).not.toBe(covered.teams[0]!.id);
  });

  it('uses self-reported familiarity to resolve otherwise equivalent roles', () => {
    const limited = pool.filter(entry => ['16000015', '16000029', '16000007', '16000013'].includes(entry.brawlerId));
    const base = { ...request, pool: limited, lockedIds: ['16000007', '16000013'] };
    const initial = success(base);
    const familiar = success({ ...base, pool: limited.map(entry => ({ ...entry, comfort: entry.brawlerId === '16000029' ? 'practiced' : 'learning' })) });
    expect(initial.teams[0]!.members.some(member => member.brawler.id === '16000015')).toBe(true);
    expect(familiar.teams[0]!.members.some(member => member.brawler.id === '16000029')).toBe(true);
  });

  it('distinguishes a continuous projectile reference from a shotgun on open Heist conditions', () => {
    const limitedPool = pool.filter(entry => ['16000000', '16000001', '16000003', '16000007'].includes(entry.brawlerId));
    const result = success({ ...request, modeId: 'heist', mapId: '15000019', pool: limitedPool, lockedIds: ['16000003', '16000007'] });
    expect(result.teams[0]!.members.some(member => member.brawler.id === '16000001')).toBe(true);
    expect(result.teams[0]!.sourceIds).toContain('official-colt');
    expect(result.teams[0]!.risks.some(risk => risk.includes('开墙可能削弱'))).toBe(false);
    expect(result.teams[0]!.risks.some(risk => risk.includes('超级技能准备'))).toBe(true);
  });

  it('exposes role gaps even when all three heroes are fixed', () => {
    const result = success({ ...request, pool: pool.filter(entry => ['16000003', '16000015', '16000029'].includes(entry.brawlerId)) });
    expect(result.teams).toHaveLength(1);
    expect(result.teams[0]!.risks.some(risk => risk.includes('全射手'))).toBe(true);
    expect(result.teams[0]!.breakdown.find(part => part.label === '缺口与风险')!.points).toBeLessThan(0);
  });

  it('does not silently reuse international knowledge in the China region', () => {
    expect(recommendTeams({ ...request, region: 'cn' }, pack)).toMatchObject({ status: 'blocked', code: 'region' });
    expect(recommendTeams({ ...request, region: 'cn' }, null)).toMatchObject({ status: 'blocked', code: 'region' });
  });

  it.each([
    { mapId: 'unknown' }, { modeId: 'heist' as const }, { terrain: { openness: 3, walls: 0, bushes: 0 } },
    { limit: 0 }, { limit: 1.5 }, { asOf: '2026-02-30' },
  ])('rejects an invalid scenario rather than supplying a default', override => {
    expect(recommendTeams({ ...request, ...override } as TeamRequest, pack)).toMatchObject({ status: 'blocked', code: 'request' });
  });

  it.each([
    { pool: pool.slice(0, 2) }, { pool: [] }, { pool: [...pool, pool[0]!] },
    { lockedIds: ['missing'] }, { lockedIds: pool.slice(0, 4).map(entry => entry.brawlerId) },
    { lockedIds: ['16000000', '16000000'] },
    { pool: [{ brawlerId: 'unknown', comfort: 'learning' as const }, ...pool] },
    { pool: [{ brawlerId: '16000000', comfort: 'invented' }, ...pool.slice(1)] as PoolEntry[] },
  ])('rejects an invalid pool', override => {
    expect(recommendTeams({ ...request, ...override }, pack)).toMatchObject({ status: 'blocked', code: 'pool' });
  });

  it.each(['2026-10-10', '2026-11-10', '2026-12-01'])('blocks a knowledge pack outside its review window on %s', asOf => {
    expect(recommendTeams({ ...request, asOf }, pack)).toMatchObject({ status: 'blocked', code: 'knowledge' });
  });

  it('blocks unreviewed, untraceable or unpermitted source records', () => {
    const pending = structuredClone(pack);
    pending.brawlers[0]!.evidence.review = 'pending';
    expect(recommendTeams(request, pending)).toMatchObject({ status: 'blocked', code: 'knowledge' });
    const noSource = structuredClone(pack);
    noSource.strategyEvidence.sourceIds = ['unregistered'];
    expect(recommendTeams(request, noSource)).toMatchObject({ status: 'blocked', code: 'knowledge' });
    const noPermission = structuredClone(pack);
    noPermission.sources[0]!.rightsStatus = 'permission-pending';
    expect(recommendTeams(request, noPermission)).toMatchObject({ status: 'blocked', code: 'knowledge' });
    const pendingMechanic = structuredClone(pack);
    pendingMechanic.brawlers[0]!.mechanics[0]!.evidence.review = 'pending';
    expect(recommendTeams(request, pendingMechanic)).toMatchObject({ status: 'blocked', code: 'knowledge' });
  });
});

describe('source scope and catalog integrity', () => {
  it('does not infer permission to train, supply AI or use images from public API access', () => {
    const api = pack.sources.find(source => source.id === 'brawlapi-reference')!;
    expect(canUseSource(api, 'original-facts')).toBe(true);
    for (const use of ['ai-input', 'training', 'asset', 'adaptation'] as const) expect(canUseSource(api, use)).toBe(false);
    expect(canUseSource({ ...api, rightsStatus: 'permission-pending' }, 'original-facts')).toBe(false);
  });
  it('has unique IDs, matching map modes and complete provenance for every published reference', () => {
    for (const collection of [pack.sources, pack.modes, pack.maps, pack.brawlers]) expect(new Set(collection.map(item => item.id)).size).toBe(collection.length);
    for (const map of pack.maps) expect(pack.modes.some(mode => mode.id === map.modeId)).toBe(true);
    for (const evidence of [pack.strategyEvidence, ...pack.modes.map(mode => mode.evidence), ...pack.maps.map(map => map.evidence),
      ...pack.brawlers.flatMap(brawler => [brawler.evidence, ...brawler.mechanics.map(mechanic => mechanic.evidence)])]) {
      expect(checkEvidence(evidence, pack.sources)).toBeNull();
      expect(evidence.checkedAt).toBe(pack.checkedAt);
    }
    expect(pack.context.patchId).toBe('live-patch-unverified');
    expect(pack.context.seasonId).toBe('live-season-unverified');
  });
});
