import { describe, expect, it } from 'vitest';
import { CN_REFERENCE_PACK, GLOBAL_REFERENCE_PACK as pack, defaultRankedDraft, recommendTeams, updateDraft, validateDraft, type KnowledgePack, type ModeId } from './index.js';

const extra: readonly ModeId[] = ['brawl-hockey', 'wipeout', 'brawl-ball-5v5', 'knockout-5v5', 'duels'];
const request = (modeId: ModeId, regionPack: KnowledgePack = pack) => ({ region: regionPack.context.region, asOf: regionPack.checkedAt,
  modeId, mapId: regionPack.maps.find(map => map.modeId === modeId)!.id, lockedIds: [] as string[],
  pool: regionPack.brawlers.map(b => ({ brawlerId: b.id, comfort: 'learning' as const })) });
const successful = (input: ReturnType<typeof request>, regionPack: KnowledgePack = pack) => {
  const result = recommendTeams(input, regionPack);
  if (result.status !== 'ok') throw Error(result.message);
  return result;
};

describe('extended ordinary modes', () => {
  it('joins each distinct source mode and exact maps in both regional reference packages', () => {
    for (const regional of [pack, CN_REFERENCE_PACK]) for (const [mode, count] of [
      ['brawl-hockey', regional === pack ? 15 : 14], ['wipeout', 12], ['brawl-ball-5v5', 7], ['knockout-5v5', 8], ['duels', regional === pack ? 12 : 10],
    ] as const) {
      expect(regional.maps.filter(map => map.modeId === mode)).toHaveLength(count);
      expect(regional.modes.some(item => item.id === mode)).toBe(true);
    }
  });
  it.each(['brawl-ball-5v5', 'knockout-5v5'] as const)('produces deterministic, distinct five-member lineups for %s and explicitly bounds full-roster search', mode => {
    const input = request(mode), result = successful(input);
    expect(result).toEqual(successful(input));
    expect(result.evaluatedCount).toBeGreaterThan(0);
    expect(result.evaluatedCount).toBeLessThanOrEqual(201376);
    expect(result.warnings[2]).toContain('未搜索全部');
    for (const team of result.teams) {
      expect(new Set(team.members.map(m => m.brawler.id)).size).toBe(5);
      expect(team.members.every(m => Boolean(m.assignment))).toBe(true);
      expect(team.score).toBe(team.breakdown.reduce((sum, p) => sum + p.points, 0));
      expect(team.members.some(m => ['16000088', '16000110'].includes(m.brawler.id))).toBe(false);
    }
  });
  it('fully evaluates a small five-player pool and preserves four or five fixed heroes', () => {
    const input = request('brawl-ball-5v5');
    expect(successful({ ...input, pool: input.pool.slice(0, 6) }).evaluatedCount).toBe(6);
    for (const length of [4, 5]) {
      const lockedIds = input.pool.slice(0, length).map(e => e.brawlerId);
      const result = successful({ ...input, lockedIds });
      expect(result.evaluatedCount).toBe(length === 4 ? 103 : 1);
      for (const team of result.teams) for (const id of lockedIds) expect(team.members.some(m => m.brawler.id === id)).toBe(true);
    }
    expect(recommendTeams({ ...input, pool: input.pool.slice(0, 4) }, pack)).toMatchObject({ status: 'blocked', code: 'pool' });
    expect(recommendTeams({ ...input, lockedIds: input.pool.slice(0, 6).map(e => e.brawlerId) }, pack)).toMatchObject({ status: 'blocked', code: 'pool' });
  });
  it('preserves personal duel order and gives no teammate-protection plan', () => {
    const input = request('duels'), lockedIds = ['16000013', '16000006', '16000001'];
    const first = successful({ ...input, lockedIds }).teams[0]!;
    expect(first.members.map(m => m.brawler.id)).toEqual(lockedIds);
    expect(first.members.map(m => m.assignment)).toEqual(['第1位出场 · 首发', '第2位出场 · 首发落败后接替', '第3位出场 · 最后备选']);
    expect(first.breakdown.find(p => p.label === '出战能力覆盖')?.explanation).toContain('不计队伍治疗');
    expect(first.risks.some(risk => risk.includes('投掷位需要队友协助保护'))).toBe(false);
    expect(successful({ ...input, lockedIds: [...lockedIds].reverse() }).teams[0]!.members.map(m => m.brawler.id)).toEqual([...lockedIds].reverse());
  });
  it('distinguishes ice puck and elimination points from football and bounty goals', () => {
    expect(successful(request('brawl-hockey')).teams[0]!.plan).toContain('冰球');
    const team = successful(request('wipeout')).teams[0]!;
    expect(team.plan).toContain('积分');
    expect(team.risks.some(risk => risk.includes('己方赏金'))).toBe(false);
  });
  it('rejects the added ordinary formats in the six-position ranked state machine', () => {
    const draft = defaultRankedDraft(pack);
    for (const mode of extra) {
      const mapId = request(mode).mapId;
      expect(validateDraft({ ...draft, mapId }, pack)).toContain('排位参考范围');
      expect(updateDraft(draft, { type: 'setup', mapId }, pack).status).toBe('blocked');
    }
  });
});
