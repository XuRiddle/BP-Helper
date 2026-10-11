import { describe, expect, it } from 'vitest';
import { CN_REFERENCE_PACK, GLOBAL_REFERENCE_PACK, defaultRankedDraft, type RankedDraft } from '@bp-helper/domain';
import { loadRankedDraft, parseRankedDraft, rankedKey } from './ranked-preferences';
const pack = GLOBAL_REFERENCE_PACK;
describe('ranked local drafts', () => {
  it('round trips bans, partial picks, my slot and pool option separately from ordinary preferences', () => {
    const draft: RankedDraft = { ...defaultRankedDraft(pack), phase: 'pick', firstSide: 'enemy', mySlot: 3, useMyPool: true,
      plannedId: '16000000', picks: ['16000001', '16000003', null, null, null, null], bans: { ally: ['16000015', null, null], enemy: ['16000015', null, null] } };
    expect(parseRankedDraft(JSON.stringify(draft), pack)).toEqual(draft);
    expect(rankedKey('global')).not.toBe(rankedKey('cn'));
    expect(rankedKey('global')).not.toContain('team-preferences');
  });
  it('rejects wrong region, stale version, illegal gaps, unknown and announced heroes', () => {
    const draft = defaultRankedDraft(pack);
    for (const change of [{ version: 'old' }, { knowledgeVersion: 'old' }, { picks: [null, '16000000', null, null, null, null] }, { plannedId: '16000110' }, { bans: { ally: [123, null, null], enemy: [null, null, null] } }, { useMyPool: 'true' }]) {
      expect(parseRankedDraft(JSON.stringify({ ...draft, ...change }), pack)).toBeNull();
    }
    expect(parseRankedDraft(JSON.stringify(draft), CN_REFERENCE_PACK)).toBeNull();
  });
  it('handles corrupt, oversized, malformed storage and removes unrecognized fields', () => {
    for (const text of [null, '', '{bad}', 'null', '[]', 'a'.repeat(8001), '{"bans":null}']) expect(parseRankedDraft(text, pack)).toBeNull();
    const parsed = parseRankedDraft(JSON.stringify({ ...defaultRankedDraft(pack), extraOption: 'ignored' }), pack)!;
    expect(Object.hasOwn(parsed, 'extraOption')).toBe(false);
  });
  it('loads each regional key and defaults only the invalid draft', () => {
    const cn = { ...defaultRankedDraft(CN_REFERENCE_PACK), firstSide: 'enemy' as const };
    const storage = { getItem: (key: string) => key === rankedKey('cn') ? JSON.stringify(cn) : 'invalid' };
    expect(loadRankedDraft(storage, CN_REFERENCE_PACK)).toEqual(cn);
    expect(loadRankedDraft(storage, pack)).toEqual(defaultRankedDraft(pack));
  });
});
