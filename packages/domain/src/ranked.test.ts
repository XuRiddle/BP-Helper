import { describe, expect, it } from 'vitest';
import { CN_REFERENCE_PACK } from './china-reference.js';
import { GLOBAL_REFERENCE_PACK } from './map-library.js';
import { assessMatchup, recommendDraft } from './draft-recommendation.js';
import { defaultRankedDraft, draftSlots, nextDraftSlot, rankedFeaturedMaps, updateDraft, validateDraft, type DraftAction, type RankedDraft } from './ranked.js';

const pack = GLOBAL_REFERENCE_PACK;
const ids = ['16000000', '16000001', '16000003', '16000009', '16000011', '16000015'];
const pool = pack.brawlers.map(b => ({ brawlerId: b.id, comfort: 'learning' as const }));
const hero = (id: string) => pack.brawlers.find(b => b.id === id)!;
function apply(draft: RankedDraft, action: DraftAction) {
  const result = updateDraft(draft, action, pack);
  expect(result.status).toBe('ok');
  if (result.status !== 'ok') throw Error(result.message);
  return result.draft;
}
const started = () => apply(defaultRankedDraft(pack), { type: 'start' });
describe('ranked draft state', () => {
  it('derives both 1-2-2-1 sides and individual global positions', () => {
    const initial = defaultRankedDraft(pack);
    expect(draftSlots(initial).map(s => s.side)).toEqual(['ally', 'enemy', 'enemy', 'ally', 'ally', 'enemy']);
    expect(draftSlots({ ...initial, firstSide: 'enemy' }).map(s => s.side)).toEqual(['enemy', 'ally', 'ally', 'enemy', 'enemy', 'ally']);
    expect(draftSlots({ ...initial, firstSide: 'enemy' }).find(s => s.side === 'ally' && s.teamSlot === 3)?.index).toBe(5);
    expect(nextDraftSlot(initial)).toBeUndefined();
    expect(nextDraftSlot(started())?.index).toBe(0);
  });
  it('accepts overlapping blind bans across teams, rejects duplicate bans within a team', () => {
    let draft = apply(defaultRankedDraft(pack), { type: 'ban', side: 'ally', slot: 0, id: ids[0]! });
    draft = apply(draft, { type: 'ban', side: 'enemy', slot: 1, id: ids[0]! });
    expect(validateDraft(draft, pack)).toBeNull();
    expect(updateDraft(draft, { type: 'ban', side: 'ally', slot: 2, id: ids[0]! }, pack).status).toBe('blocked');
    draft = apply(draft, { type: 'start' });
    expect(updateDraft(draft, { type: 'pick', index: 0, id: ids[0]! }, pack).status).toBe('blocked');
    expect(updateDraft(draft, { type: 'ban', side: 'ally', slot: 0, id: ids[1]! }, pack).status).toBe('blocked');
  });
  it('blocks skipped, repeated, announced and out-of-range picks', () => {
    const draft = started();
    for (const index of [-1, 1, 6, 0.5]) expect(updateDraft(draft, { type: 'pick', index, id: ids[0]! }, pack).status).toBe('blocked');
    expect(updateDraft(draft, { type: 'pick', index: 0, id: '16000110' }, pack).status).toBe('blocked');
    const one = apply(draft, { type: 'pick', index: 0, id: ids[0]! });
    expect(updateDraft(one, { type: 'pick', index: 1, id: ids[0]! }, pack).status).toBe('blocked');
    expect(draft.picks.every(id => id === null)).toBe(true);
  });
  it('reaches a complete legal six-pick draft on either side', () => {
    for (const firstSide of ['ally', 'enemy'] as const) {
      let draft = apply(defaultRankedDraft(pack), { type: 'setup', firstSide });
      draft = apply(draft, { type: 'start' });
      ids.forEach((id, index) => { draft = apply(draft, { type: 'pick', index, id }); });
      expect(validateDraft(draft, pack)).toBeNull();
      expect(nextDraftSlot(draft)).toBeUndefined();
      expect(draftSlots(draft).filter(s => s.side === 'ally')).toHaveLength(3);
    }
  });
  it('editing or clearing an earlier pick clears its dependent tail, leaving source state unchanged', () => {
    let draft = started();
    ids.forEach((id, index) => { draft = apply(draft, { type: 'pick', index, id }); });
    const changed = apply(draft, { type: 'pick', index: 1, id: ids[5]! });
    expect(changed.picks).toEqual([ids[0], ids[5], null, null, null, null]);
    expect(apply(draft, { type: 'pick', index: 2, id: null }).picks).toEqual([ids[0], ids[1], null, null, null, null]);
    expect(apply(draft, { type: 'pick', index: 0, id: ids[0]! }).picks).toEqual(ids);
    expect(draft.picks).toEqual(ids);
  });
  it('setup changes reset dependent picks and formats reset bans, without mutating knowledge', () => {
    let draft = apply(defaultRankedDraft(pack), { type: 'ban', side: 'ally', slot: 0, id: ids[5]! });
    draft = apply(draft, { type: 'start' });
    draft = apply(draft, { type: 'pick', index: 0, id: ids[0]! });
    const reordered = apply(draft, { type: 'setup', firstSide: 'enemy' });
    expect(reordered.picks.every(id => id === null)).toBe(true);
    expect(reordered.bans).toEqual(draft.bans);
    expect(apply(draft, { type: 'setup', format: 'all-pick' }).bans.ally).toEqual([null, null, null]);
    expect(apply(draft, { type: 'setup', mySlot: 3 }).picks).toEqual(draft.picks);
  });
  it('all-pick records visible slots without inventing an order and permits opposite-team mirror picks', () => {
    let draft = apply(defaultRankedDraft(pack), { type: 'setup', format: 'all-pick' });
    draft = apply(draft, { type: 'pick', index: 5, id: ids[0]! });
    draft = apply(draft, { type: 'pick', index: 0, id: ids[0]! });
    expect(validateDraft(draft, pack)).toBeNull();
    expect(updateDraft(draft, { type: 'pick', index: 1, id: ids[0]! }, pack).status).toBe('blocked');
    expect(updateDraft(draft, { type: 'ban', side: 'ally', slot: 0, id: ids[1]! }, pack).status).toBe('blocked');
    expect(draftSlots(draft).map(s => s.side)).toEqual(['ally', 'ally', 'ally', 'enemy', 'enemy', 'enemy']);
  });
  it('uses a region-specific announced subset and rejects cross-region and stale draft state', () => {
    expect(rankedFeaturedMaps(pack).every(map => pack.maps.includes(map))).toBe(true);
    expect(rankedFeaturedMaps(CN_REFERENCE_PACK).map(m => m.id)).not.toEqual(rankedFeaturedMaps(pack).map(m => m.id));
    expect(validateDraft(defaultRankedDraft(pack), CN_REFERENCE_PACK)).toContain('版本');
    expect(validateDraft({ ...defaultRankedDraft(pack), version: 'old' }, pack)).toContain('版本');
    expect(validateDraft({ ...defaultRankedDraft(pack), picks: [null, ids[0]!, null, null, null, null] }, pack)).not.toBeNull();
  });
});
describe('conditional draft analysis', () => {
  it('provides conditional anti-tank and anti-dive facts without declaring certain wins', () => {
    const map = pack.maps.find(m => m.modeId === 'brawl-ball')!;
    expect(assessMatchup(hero('16000039'), hero('16000020'), map).reasons.join()).toContain('百分比');
    expect(assessMatchup(hero('16000035'), hero('16000043'), map).reasons.join()).toContain('技能');
    expect(assessMatchup(hero('16000109'), hero('16000043'), map).reasons.join()).toContain('装备');
    const { profile: _, ...noProfile } = hero(ids[0]!);
    expect(assessMatchup(noProfile, hero(ids[1]!), map).points).toBe(0);
  });
  it('does not treat a ranged retreat ability as an assassin dive', () => {
    const map = pack.maps.find(m => m.modeId === 'gem-grab')!;
    expect(assessMatchup(hero('16000015'), hero('16000022'), map).reasons.join()).not.toContain('有机会接近');
    expect(assessMatchup(hero('16000011'), hero('16000022'), map).reasons.join()).toContain('有机会接近');
    expect(assessMatchup(hero('16000043'), hero('16000042'), map).reasons.join()).toContain('保护空窗');
  });
  it('is deterministic, bounded and excludes bans, taken heroes and announcements', () => {
    let draft = apply(defaultRankedDraft(pack), { type: 'ban', side: 'enemy', slot: 0, id: ids[0]! });
    draft = apply(draft, { type: 'start' });
    draft = apply(draft, { type: 'pick', index: 0, id: ids[1]! });
    const request = { draft, pool, asOf: '2026-10-12' };
    const result = recommendDraft(request, pack);
    expect(result).toEqual(recommendDraft(request, pack));
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') throw Error(result.message);
    expect(result.evaluatedCount).toBe(105);
    for (const candidate of result.candidates) {
      expect([ids[0], ids[1], '16000110']).not.toContain(candidate.brawler.id);
      expect(candidate.responses.length).toBeLessThanOrEqual(3);
      expect(candidate.score).toBe(candidate.breakdown.reduce((sum, part) => sum + part.points, 0));
      expect(candidate.sourceIds.length).toBeGreaterThan(0);
      for (const response of candidate.responses) expect([ids[0], ids[1], candidate.brawler.id]).not.toContain(response.brawler.id);
      expect(apply(draft, { type: 'pick', index: result.target!.index, id: candidate.brawler.id }).picks[1]).toBe(candidate.brawler.id);
    }
  });
  it('restricts only my slot to my pool, not teammate and opponent slots', () => {
    const own = { ...started(), useMyPool: true };
    const mine = [{ brawlerId: ids[0]!, comfort: 'practiced' as const }];
    const result = recommendDraft({ draft: own, pool: mine, asOf: '2026-10-12' }, pack);
    if (result.status !== 'ok') throw Error(result.message);
    expect(result.candidates.map(c => c.brawler.id)).toEqual([ids[0]]);
    const enemy = apply(own, { type: 'pick', index: 0, id: ids[0]! });
    const enemyResult = recommendDraft({ draft: enemy, pool: mine, asOf: '2026-10-12' }, pack);
    if (enemyResult.status !== 'ok') throw Error(enemyResult.message);
    expect(enemyResult.evaluatedCount).toBe(106);
    expect(enemyResult.candidates.every(c => c.breakdown.find(p => p.label === '个人熟练度')!.points === 0)).toBe(true);
    const teammate = { ...started(), mySlot: 3 as const, useMyPool: true };
    const teammateResult = recommendDraft({ draft: teammate, pool: [], asOf: '2026-10-12' }, pack);
    if (teammateResult.status !== 'ok') throw Error(teammateResult.message);
    expect(teammateResult.evaluatedCount).toBe(107);
  });
  it('last pick targets known enemies and has no imaginary future enemy reply', () => {
    let draft = apply(defaultRankedDraft(pack), { type: 'setup', firstSide: 'enemy', mySlot: 3 });
    draft = apply(draft, { type: 'start' });
    const firstFive = ['16000020', '16000001', '16000003', '16000043', '16000009'];
    firstFive.forEach((id, index) => { draft = apply(draft, { type: 'pick', index, id }); });
    const result = recommendDraft({ draft, pool, asOf: '2026-10-12', limit: 10 }, pack);
    if (result.status !== 'ok') throw Error(result.message);
    expect(result.target).toMatchObject({ index: 5, side: 'ally', teamSlot: 3 });
    expect(result.candidates.every(c => c.responses.length === 0 && c.breakdown.find(p => p.label === '后续被反制风险')!.points === 0)).toBe(true);
    const colette = recommendDraft({ draft: { ...draft, useMyPool: true }, pool: [{ brawlerId: '16000039', comfort: 'learning' }], asOf: '2026-10-12' }, pack);
    if (colette.status !== 'ok') throw Error(colette.message);
    expect(colette.candidates[0]!.reasons.join()).toContain('百分比');
    expect(colette.candidates[0]!.breakdown.find(p => p.label === '应对已选对手')!.explanation).toContain('权重为2');
  });
  it('ban advice protects a planned hero, changes with first side, and never bans the plan', () => {
    const initial = { ...defaultRankedDraft(pack), plannedId: '16000043' };
    const result = recommendDraft({ draft: initial, pool, asOf: '2026-10-12' }, pack);
    if (result.status !== 'ok') throw Error(result.message);
    expect(result.bans.every(b => b.brawler.id !== initial.plannedId && b.breakdown.some(p => p.label === '保护计划英雄'))).toBe(true);
    const second = recommendDraft({ draft: { ...initial, firstSide: 'enemy' }, pool, asOf: '2026-10-12' }, pack);
    if (second.status !== 'ok') throw Error(second.message);
    expect(second.bans.every(b => b.breakdown.some(p => p.label === '对方先手'))).toBe(true);
  });
  it('all-pick avoids first-pick pressure and permits recording only visible opponents', () => {
    const draft = apply(defaultRankedDraft(pack), { type: 'setup', format: 'all-pick' });
    const result = recommendDraft({ draft, pool, asOf: '2026-10-12' }, pack);
    if (result.status !== 'ok') throw Error(result.message);
    expect(result.bans).toHaveLength(0);
    expect(result.candidates.every(c => c.breakdown.find(p => p.label === '后续被反制风险')!.points === 0)).toBe(true);
    expect(result.warnings.join()).toContain('同时选人');
  });
  it('stops on expired dates, rights failures, invalid target, pool or missing map analysis', () => {
    const request = { draft: started(), pool, asOf: '2026-10-12' };
    expect(recommendDraft({ ...request, asOf: '2026-02-30' }, pack).status).toBe('blocked');
    expect(recommendDraft({ ...request, asOf: '2026-11-10' }, pack).status).toBe('blocked');
    expect(recommendDraft({ ...request, targetIndex: 1 }, pack).status).toBe('blocked');
    expect(recommendDraft({ ...request, pool: [pool[0]!, pool[0]!] }, pack).status).toBe('blocked');
    const restricted = { ...pack, sources: pack.sources.map(s => ({ ...s, allowedUses: [] })) };
    expect(recommendDraft(request, restricted).status).toBe('blocked');
    const missingLayout = { ...pack, maps: pack.maps.map(m => ({ ...m, terrainReview: 'player-required' as const })) };
    expect(recommendDraft(request, missingLayout).status).toBe('blocked');
    expect(recommendDraft(request, CN_REFERENCE_PACK).status).toBe('blocked');
    const cn = recommendDraft({ draft: { ...defaultRankedDraft(CN_REFERENCE_PACK), phase: 'pick' }, pool, asOf: '2026-10-12' }, CN_REFERENCE_PACK);
    if (cn.status !== 'ok') throw Error(cn.message);
    expect(cn.context.region).toBe('cn');
    expect(cn.context.rulesetId.startsWith('cn-')).toBe(true);
    expect(cn.warnings.join()).toContain('国服');
  });
});
