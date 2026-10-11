import snapshot from './data/global-map-catalog.json';
import profiles from './data/global-map-profiles.json';
import { GLOBAL_STARTER_PACK, KNOWLEDGE_SOURCES } from './catalog.js';
import { GAME_DATA_SOURCE, GLOBAL_BRAWLERS } from './roster.js';
import type { KnowledgePack, KnowledgeSource, MapKnowledge, MapTerrain, ModeId } from './knowledge.js';

export type MapAvailability = 'source-enabled' | 'directory-only';
export interface CatalogMap {
  id: string;
  modeId: string;
  name: string;
  chineseName: string | null;
  layoutVersion: number | null;
  availability: MapAvailability;
}
export interface CatalogMode { id: string; name: string; chineseName: string | null; sourceDisabled: boolean | null }
export const GLOBAL_MAP_CATALOG = {
  ...snapshot, region: 'global' as const,
  maps: snapshot.maps.map((map): CatalogMap => {
    if (map.availability !== 'source-enabled' && map.availability !== 'directory-only') throw Error('Invalid published map status');
    return { ...map, availability: map.availability };
  }),
  modes: snapshot.modes as readonly CatalogMode[],
};
export const CORE_MODE_IDS: Readonly<Record<string, ModeId>> = {
  '48000000': 'gem-grab', '48000002': 'heist', '48000003': 'bounty',
  '48000005': 'brawl-ball', '48000017': 'hot-zone', '48000020': 'knockout',
};
export const RECOMMENDATION_MODE_IDS: Readonly<Record<string, ModeId>> = {
  ...CORE_MODE_IDS, '48000045': 'brawl-hockey', '48000025': 'wipeout',
  '48000032': 'brawl-ball-5v5', '48000035': 'knockout-5v5', '48000024': 'duels',
};
export const CATALOG_SOURCE: KnowledgeSource = {
  id: 'global-map-directory', title: 'BrawlAPI / Brawlify · 模式与地图目录事实',
  url: 'https://brawlapi.com/', publisher: 'BrawlAPI / Brawlify', checkedAt: snapshot.checkedAt,
  rightsStatus: 'limited-factual-reference', allowedUses: ['original-facts'],
  rightsNote: '应用户要求扩充目录，仅提取名称、ID、模式关联、布局版本与停用标记，并链接原站。目录是来源快照，不能证明当前轮换或国服覆盖。不导入攻略文案、地图图片、完整原始响应、统计榜单或 AI 训练数据；免费 API 不是这些用途的授权。',
};
export const SUPPORT_SOURCE: KnowledgeSource = {
  id: 'official-mode-rules', title: 'Supercell Support · Game Modes',
  url: 'https://support.supercell.com/brawl-stars/en/articles/game-modes-13.html', publisher: 'Supercell',
  checkedAt: '2026-10-12', rightsStatus: 'conditional-policy', allowedUses: ['original-facts'],
  rightsNote: '核对热区占领、淘汰赛回合、赏金、积分争夺与个人车轮擂台目标，只展示自行编写的短事实说明。官方英文资料用于国际服；国服适用性保留独立参考假设。',
};
const modeEvidence = (note: string) => ({ sourceIds: [SUPPORT_SOURCE.id], checkedAt: snapshot.checkedAt, review: 'source-checked' as const, kind: 'original-facts' as const, note });
export const EXTRA_MODE_SOURCES: readonly KnowledgeSource[] = [
  { id: 'official-hockey', title: 'Supercell · Toy Story 更新中的乱斗冰球规则', url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/patch-notes-toy-story/', publisher: 'Supercell', checkedAt: '2026-10-12', rightsStatus: 'conditional-policy', allowedUses: ['original-facts'], rightsNote: '核对3v3冰球与滑动冰球、进球目标，发布原创短事实说明；历史介绍不证明今日轮换或国服现行数值。' },
  { id: 'official-five-player', title: 'Supercell · 5v5 玩法介绍与地图公告', url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/starrtoon-patch-notes/', publisher: 'Supercell', checkedAt: '2026-10-12', rightsStatus: 'conditional-policy', allowedUses: ['original-facts'], rightsNote: '核对五人队、大型地图与足球横向目标，仅发布原创概要；不移植历史平衡数值。' },
  { id: 'official-five-knockout', title: 'Supercell · August 2026 的5v5淘汰赛地图修复', url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/', publisher: 'Supercell', checkedAt: '2026-10-12', rightsStatus: 'conditional-policy', allowedUses: ['original-facts'], rightsNote: '核对5v5淘汰赛及Crescendo/Brawlerverse地图身份，结合来源模式字段与官方淘汰规则简述；不估计特殊增益。' },
];
const extraEvidence = (sourceIds: string[], note: string) => ({ sourceIds, checkedAt: '2026-10-12', review: 'source-checked' as const, kind: 'original-facts' as const, note });
const maps: MapKnowledge[] = GLOBAL_MAP_CATALOG.maps.filter(map => map.availability === 'source-enabled' && RECOMMENDATION_MODE_IDS[map.modeId]).map(map => {
  const derived = profiles.maps.find(item => item.id === map.id);
  if (!derived) throw Error(`Missing layout profile ${map.id}`);
  return {
    id: map.id, name: map.name, modeId: RECOMMENDATION_MODE_IDS[map.modeId]!,
    terrain: derived.terrain as MapTerrain, terrainReview: 'layout-derived', profile: derived.profile,
    layoutNote: `${derived.profile.tags.join('、')}。${derived.profile.composition}。`,
    referenceUrl: `https://brawlify.com/maps/${map.id}`,
    evidence: { sourceIds: [CATALOG_SOURCE.id, GAME_DATA_SOURCE.id, 'project-rules'], checkedAt: profiles.checkedAt, review: 'source-checked', kind: 'original-facts', note: `国际服地图ID ${map.id} 精确关联 locations.Map=${derived.profile.rawMapName}；生成 ${profiles.generatedAt}，布局SHA256 ${derived.profile.layoutHash}。格子事实按原创几何规则提取，战术为项目原创；未知实体保守中断路径，不模拟弹速、斜线视野或实时轮换。` },
  };
});

export const GLOBAL_REFERENCE_PACK: KnowledgePack = {
  ...GLOBAL_STARTER_PACK,
  context: { ...GLOBAL_STARTER_PACK.context, rulesetId: 'ordinary-lineups-no-modifiers-v2', knowledgeVersion: 'global-reference-2026-10-12.1', engineVersion: '0.5.0' },
  checkedAt: '2026-10-12',
  sources: [...KNOWLEDGE_SOURCES, CATALOG_SOURCE, SUPPORT_SOURCE, GAME_DATA_SOURCE, ...EXTRA_MODE_SOURCES],
  maps: [...GLOBAL_STARTER_PACK.maps.map(original => maps.find(map => map.id === original.id)!), ...maps.filter(map => !GLOBAL_STARTER_PACK.maps.some(original => original.id === map.id))],
  brawlers: GLOBAL_BRAWLERS,
  modes: [...GLOBAL_STARTER_PACK.modes,
    { id: 'bounty', name: '赏金猎人', englishName: 'Bounty', objective: '击败对手争取星数，同时保护己方高赏金队友。', evidence: modeEvidence('核对赏金猎人的击败得星与自身赏金风险；项目原创简述。') },
    { id: 'hot-zone', name: '热区争夺', englishName: 'Hot Zone', objective: '占领地图上的热区，比对手更快完成占领目标。', evidence: modeEvidence('官方支持页明确一处或多处热区的占领目标；不把占区人数直接换算为进度速度。') },
    { id: 'knockout', name: '乱斗淘汰赛', englishName: 'Knockout', objective: '协作淘汰敌队；被淘汰的英雄要到下一回合才能重新加入。', evidence: modeEvidence('核对分回合淘汰及回合内不能复活的规则；项目原创简述。') },
    { id: 'brawl-hockey', name: '乱斗冰球', englishName: 'Brawl Hockey', objective: '3v3争夺会滑行的冰球，配合射门并封堵己方球门。', evidence: extraEvidence(['official-hockey'], '官方历史玩法介绍为3v3、滑动冰球与进球目标；不据此证明当前轮换。') },
    { id: 'wipeout', name: '积分争夺赛', englishName: 'Wipeout', objective: '3v3通过淘汰对手获得积分，兼顾安全输出与自身存活。', evidence: extraEvidence([SUPPORT_SOURCE.id], '当前官方支持页区分3v3 Wipeout、5v5和多队变体；此处仅接入标准3v3。') },
    { id: 'brawl-ball-5v5', name: '5V5乱斗足球', englishName: 'Brawl Ball 5v5', objective: '五人队在大型足球地图上协作推进、传球射门并回防。', evidence: extraEvidence(['official-five-player', CATALOG_SOURCE.id], '5v5足球大型横向地图与五人队，原始模式字段BrawlBall5v5独立；不与三人地图合并。') },
    { id: 'knockout-5v5', name: '5V5乱斗淘汰赛', englishName: 'Knockout 5v5', objective: '五人队进行回合淘汰，保持存活和接应；特殊增益未进入评分。', evidence: extraEvidence(['official-five-knockout', SUPPORT_SOURCE.id, CATALOG_SOURCE.id], '官方最新修复与来源Knockout5v5字段确认独立五人模式；仅分析基础地图与五人分工，不模拟其特殊增益。') },
    { id: 'duels', name: '车轮擂台赛', englishName: 'Duels', objective: '1v1，各自带三位英雄依次上场；胜者继续，败者换下一位，直到一方三位全部落败。', evidence: extraEvidence([SUPPORT_SOURCE.id], '当前官方支持页确认个人三英雄轮替与胜者继续；不作为三人队协作。') },
  ],
  coverageNote: '国际服参考：11个模式（8个3v3、2个5v5、车轮擂台赛）、194张内置分析地图、107位参考英雄。地图字段生成于2026-10-03，本次新增模式核查2026-10-12；未证明今日轮换。5v5使用候选筛选，车轮擂台赛按个人出场顺序，不模拟特殊增益、技能继承或对手出场。完整形态、装备、Buffies、当前Meta及实测胜率仍未建模。文斯开放待核验与已下线巴斯光年排除推荐。',
};

export function findCatalogMaps(query: string, modeId?: string, availability?: MapAvailability): readonly CatalogMap[] {
  const term = query.trim().toLocaleLowerCase('en-US');
  return GLOBAL_MAP_CATALOG.maps.filter(map => (!modeId || map.modeId === modeId)
    && (!availability || map.availability === availability)
    && `${map.id} ${map.name} ${map.chineseName ?? ''}`.toLocaleLowerCase('en-US').includes(term));
}

// A season reported by the user is useful context, but cannot certify a server's rules.
export const REGION_RELEASES = {
  cn: { season: '第55赛季 · 商店版本69.114.1', seasonStatus: '赛季由用户提供；腾讯官方入驻商店更新记录已核查', note: 'TapTap国服官方页面登记69.114.1（69114），更新日期2026-09-28；这是分发渠道记录，不能证明你的已安装小版本或完整地图轮换。国服独立平衡与地图包仍待核验。', sources: ['https://www.taptap.cn/app/192705', 'https://bs.qq.com/'] },
  global: { season: 'UPDATE 69 · 9–10月内容公告', seasonStatus: '官方公告已核对；当前客户端小版本与赛季编号待核验', note: '官方商店更新信息含 Cosmo、Vince；8月更新公告已追加9月16日平衡修订。不能固定按“领先国服一个版本”换算。', sources: ['https://play.google.com/store/apps/details?id=com.supercell.brawlstars&hl=en', 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/'] },
} as const;

export const GLOBAL_UPDATE_NOTES = [
  { title: '完整英雄目录', body: '本次核查目录109条：107位进入参考池，包括科斯莫；文斯已获官方预告确认，但具体开放状态待核验，单列并排除推荐；巴斯光年为已下线限时英雄。接口的发布标记可能包含预载，不能单独证明玩家可用。' },
  { title: '模式与地图', body: '公告介绍捉迷藏与联动活动，并列出宝石、足球、热区、淘汰赛等新增地图。目录保留模式和地图 ID，可用状态仍需以本局客户端核对。' },
  { title: '9月16日平衡修订', body: '同一公告后续调整了 Shade、Gus、El Primo、Amber、Nori、Wendy、Brock 等；Poco、Chuck、Ollie 等也有增强条目。评分没有把历史数值当成当前数值。' },
] as const;

export const CN_UPDATE_NOTES = [
  { title: '独立国服版本记录', body: '腾讯官方入驻的TapTap页面：69.114.1（69114），2026-09-28更新；第55赛季为玩家提供信息。渠道版本与实际客户端分别核对。' },
  { title: '国服公告中的英雄与强化', body: '国服更新记录列出文斯、科斯莫，以及琥珀、艾尔·普里莫、波克、谢德、查克、格斯的强化内容。仅登记公告事实，尚不据此填入国际服数值。' },
  { title: '资料不依赖账号API', body: '地图打法和英雄特点可以从国服官方公告、客户端核验与获许可的复盘建立。账号查询接口另行验证；国服内容缺口不能全部归因于API。' },
] as const;
