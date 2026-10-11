import { describe, expect, it } from 'vitest';
import { CN_REFERENCE_PACK, GLOBAL_REFERENCE_PACK, GLOBAL_STARTER_PACK, recommendTeams, type KnowledgePack } from '@bp-helper/domain';
import { chinesePresentation, externalReferenceName } from './presentation';

const pack = GLOBAL_STARTER_PACK;

describe('Chinese presentation and game identity', () => {
  it('translates the explicitly derived China reference without changing its context or assumption evidence', () => {
    const translated = chinesePresentation(CN_REFERENCE_PACK);
    expect(translated.context).toEqual(CN_REFERENCE_PACK.context);
    expect(translated.referenceBasis).toEqual(CN_REFERENCE_PACK.referenceBasis);
    expect(translated.brawlers.find(b => b.id === '16000108')?.name).toBe('温蒂');
    expect(translated.maps.find(m => m.id === '15000007')?.name).toBe('硬石矿井');
    expect(translated.brawlers.every(b => b.evidence.review === 'assumption-reviewed')).toBe(true);
    const result = recommendTeams({ region: 'cn', modeId: translated.maps[0]!.modeId, mapId: translated.maps[0]!.id, asOf: translated.checkedAt,
      pool: translated.brawlers.map(b => ({ brawlerId: b.id, comfort: 'learning' })), lockedIds: ['16000108', '16000004', '16000001'] }, translated);
    expect(result).toMatchObject({ status: 'ok', evaluatedCount: 1, context: CN_REFERENCE_PACK.context });
  });
  it('keeps full-roster scoring and fixed new heroes unchanged while translating explanations', () => {
    const original = GLOBAL_REFERENCE_PACK;
    const input = { region: 'global' as const, modeId: original.maps[0]!.modeId, mapId: original.maps[0]!.id, asOf: original.checkedAt,
      pool: original.brawlers.map(b => ({ brawlerId: b.id, comfort: 'learning' as const })), lockedIds: ['16000108'] };
    const global = recommendTeams(input, original), translated = recommendTeams(input, chinesePresentation(original));
    if (global.status !== 'ok' || translated.status !== 'ok') throw Error('Full reference unavailable');
    const identity = (result: typeof global) => result.teams.map(team => ({ id: team.id, score: team.score,
      points: team.breakdown.map(part => ({ label: part.label, points: part.points })), members: team.members.map(m => m.brawler.id), sourceIds: team.sourceIds }));
    expect(identity(translated)).toEqual(identity(global));
    expect(translated.teams.every(team => team.members.some(member => member.brawler.name === '温蒂'))).toBe(true);
  });
  it('translates additional cited names without making those heroes available to scoring', () => {
    expect(externalReferenceName('Gus')).toBe('格斯');
    expect(externalReferenceName('Shade')).toBe('谢德');
    expect(externalReferenceName('Unknown')).toBe('Unknown');
    expect(pack.brawlers.some(brawler => brawler.name === 'Gus')).toBe(false);
  });
  it.each(pack.maps)('keeps recommendation identities, scores and evidence unchanged on $id', map => {
    const request = {
      region: pack.context.region, modeId: map.modeId, mapId: map.id, asOf: pack.checkedAt,
      pool: pack.brawlers.map(brawler => ({ brawlerId: brawler.id, comfort: 'learning' as const })),
      lockedIds: ['16000001'],
    };
    const reference = recommendTeams(request, pack);
    const chinese = recommendTeams(request, chinesePresentation(pack));
    expect(reference.status).toBe('ok');
    expect(chinese.status).toBe('ok');
    if (reference.status !== 'ok' || chinese.status !== 'ok') throw new Error('Invalid reference scenario');
    const identity = (result: typeof reference) => ({
      context: result.context, evaluatedCount: result.evaluatedCount,
      teams: result.teams.map(team => ({ id: team.id, score: team.score, breakdown: team.breakdown,
        members: team.members.map(member => member.brawler.id), sourceIds: team.sourceIds })),
    });
    expect(identity(chinese)).toEqual(identity(reference));
  });

  it('does not mutate the source catalogue or infer names for an unknown entry', () => {
    const input = structuredClone(pack);
    input.brawlers = [...input.brawlers, { ...input.brawlers[0]!, id: 'unreviewed', name: 'Source name' }];
    const snapshot = JSON.stringify(input);
    const translated = chinesePresentation(input);
    expect(translated.brawlers.at(-1)?.name).toBe('Source name');
    expect(translated.brawlers[0]?.name).not.toBe(input.brawlers[0]?.name);
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it('does not apply international names to a China knowledge pack or enable China recommendations', () => {
    const china: KnowledgePack = { ...pack, context: { ...pack.context, region: 'cn' } };
    expect(chinesePresentation(china)).toBe(china);
    const result = recommendTeams({ region: 'cn', modeId: pack.modes[0]!.id, mapId: pack.maps[0]!.id,
      pool: pack.brawlers.map(brawler => ({ brawlerId: brawler.id, comfort: 'learning' })),
      lockedIds: [], asOf: pack.checkedAt }, chinesePresentation(pack));
    expect(result).toMatchObject({ status: 'blocked', code: 'region' });
  });
});
