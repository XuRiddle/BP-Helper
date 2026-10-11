import { RECOMMENDATION_MODE_IDS, GLOBAL_MAP_CATALOG, GLOBAL_REFERENCE_PACK, type CatalogMap, type MapAvailability } from './map-library.js';
import { ANNOUNCED_BRAWLERS, GAME_DATA_SOURCE } from './roster.js';
import type { Evidence, KnowledgePack, KnowledgeSource } from './knowledge.js';

const checkedAt = '2026-10-12';
export const CN_STORE_SOURCE: KnowledgeSource = {
  id: 'cn-official-store', title: '腾讯官方入驻 TapTap · 国服更新记录', url: 'https://www.taptap.cn/app/192705',
  publisher: '深圳市腾讯计算机系统有限公司 / TapTap', checkedAt, rightsStatus: 'limited-factual-reference',
  allowedUses: ['original-facts', 'original-rule'],
  rightsNote: '仅核对国服渠道版本69.114.1、2026-09-28更新日期与已公告的英雄/强化名称，自行编写摘要。不据此证明英雄已向每位玩家开放、完整技能数值或地图轮换。',
};
export const CN_BASELINE_SOURCE: KnowledgeSource = {
  id: 'cn-previous-global-release', title: 'Supercell · 前一批国际服内容（6月更新及7–8月修订）',
  url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-june-2026/', publisher: 'Supercell',
  checkedAt, rightsStatus: 'conditional-policy', allowedUses: ['original-facts', 'original-rule'],
  rightsNote: '用前一批内容划定国服参考范围，包括Nori、Wendy；最新8月更新新增名单用于排除尚无国服确认的地图。是项目参考假设，不是国服历史快照或数值回滚。只展示原创摘要。',
};
export const CN_REFERENCE_SOURCE: KnowledgeSource = {
  id: 'cn-reference-policy', title: 'BP Helper · 国服前一版参考假设与原创配队规则',
  url: '#cn-reference-basis', publisher: '本项目', checkedAt, rightsStatus: 'original', allowedUses: ['original-rule'],
  rightsNote: '按用户指定的“缺独立资料时参考国际服前一版”制作。已知国服公告优先；未知布局与基础能力借用明确注明来源的国际服派生字段。不冒充国服实测、现役目录或完整历史技能包，不移植国际服胜率和平衡数值。',
};

// These names are explicitly listed as new in the August release, not inferred from IDs.
export const CN_DEFERRED_MAP_NAMES = [
  'Tread Carefully', 'In Demand', 'Pump It Up', 'Dungeon Train', 'Stroke of Luck',
  'Stone Skipping', 'False Sense Of Security', 'Alchemy', 'Net Presence', 'Triple Threat', "Brawler's Rift",
] as const;
const deferredNames = new Set<string>(CN_DEFERRED_MAP_NAMES.map(name => name.toLocaleLowerCase('en-US')));
const isBaselineMap = (map: CatalogMap) => !deferredNames.has(map.name.toLocaleLowerCase('en-US')) && map.modeId !== '48000083';

export const CN_MAP_CATALOG = {
  ...GLOBAL_MAP_CATALOG, region: 'cn' as const, referenceStatus: 'assumed-previous-release' as const,
  maps: GLOBAL_MAP_CATALOG.maps.filter(isBaselineMap).map(map => ({ ...map })),
  modes: GLOBAL_MAP_CATALOG.modes.filter(mode => mode.id !== '48000083').map(mode => ({ ...mode })),
};

function referenceEvidence(original: Evidence, extraSourceIds: readonly string[] = []): Evidence {
  return { sourceIds: [CN_REFERENCE_SOURCE.id, CN_BASELINE_SOURCE.id, GAME_DATA_SOURCE.id, ...extraSourceIds],
    checkedAt, review: 'assumption-reviewed', kind: 'original-rule',
    note: '国服适用性为前一版参考假设，来源事实仍属于国际服；尚未完成国服实机核验。原始追溯：' + original.note };
}

// Clone before applying the regional decisions; no global metadata or evidence is rewritten.
const origin = structuredClone(GLOBAL_REFERENCE_PACK);
const eligibleMapIds = new Set(CN_MAP_CATALOG.maps.filter(map => map.availability === 'source-enabled' && RECOMMENDATION_MODE_IDS[map.modeId]).map(map => map.id));
export const CN_REFERENCE_PACK: KnowledgePack = {
  ...origin,
  context: { region: 'cn', patchId: 'cn-69.114.1-store-with-previous-release-reference', seasonId: 'cn-season-55-user-reported',
    rulesetId: 'cn-standard-lineups-reference-v2', knowledgeVersion: 'cn-reference-2026-10-12.1', engineVersion: origin.context.engineVersion },
  checkedAt,
  sources: [...origin.sources, CN_STORE_SOURCE, CN_BASELINE_SOURCE, CN_REFERENCE_SOURCE],
  referenceBasis: { kind: 'previous-global-release', originRegion: 'global', originKnowledgeVersion: origin.context.knowledgeVersion,
    baselineTitle: '6月更新内容及7–8月修订', baselineUrl: CN_BASELINE_SOURCE.url,
    latestUrl: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/', assumedReleaseLag: 1,
    note: '未知内容按前一批国际服参考，暂不加入最新公告新增地图和捉迷藏。国服公告已提到科斯莫，故将其作为可手动选择的参考英雄；文斯仅列公告。布局和基础能力来自2026-10-03国际服字段，没有还原上一版数值或证明国服布局相同。' },
  modes: origin.modes.map(mode => ({ ...mode, evidence: referenceEvidence(mode.evidence) })),
  maps: origin.maps.filter(map => eligibleMapIds.has(map.id)).map(map => ({ ...map, evidence: referenceEvidence(map.evidence) })),
  brawlers: origin.brawlers.map(brawler => ({ ...brawler,
    evidence: referenceEvidence(brawler.evidence, brawler.id === '16000109' ? [CN_STORE_SOURCE.id] : []),
    mechanics: brawler.mechanics.map(mechanic => ({ ...mechanic, evidence: referenceEvidence(mechanic.evidence) })),
  })),
  strategyEvidence: referenceEvidence(origin.strategyEvidence),
  coverageNote: '国服第55赛季参考包：11个模式（8个3v3、2个5v5、车轮擂台赛）、185张候选分析地图、107位参考英雄。已知国服公告优先，未知内容按前一批国际服估算；布局与基础能力借用国际服来源，不代表国服完整现役目录、今日轮换或当前Meta。5v5候选筛选与车轮擂台赛出场分析均为原创参考，规则分不是胜率。科斯莫按公告保留可选参考，文斯与历史巴斯光年排除。',
};

export const CN_ANNOUNCED_BRAWLERS = ANNOUNCED_BRAWLERS.map(brawler => ({ ...brawler, region: 'cn' as const,
  url: CN_STORE_SOURCE.url, announcedAt: '2026-09-28',
  note: '国服更新记录已公布文斯；具体解锁/抢先体验状态仍待核验，暂不加入普通推荐。技能介绍仅作国际服官方公告参考。' }));

export function findChinaCatalogMaps(query: string, modeId?: string, availability?: MapAvailability): readonly CatalogMap[] {
  const term = query.trim().toLocaleLowerCase('en-US');
  return CN_MAP_CATALOG.maps.filter(map => (!modeId || map.modeId === modeId) && (!availability || map.availability === availability)
    && `${map.id} ${map.name} ${map.chineseName ?? ''}`.toLocaleLowerCase('en-US').includes(term));
}

