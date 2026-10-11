import type { BrawlerRole, Evidence, KnowledgePack, KnowledgeSource, MechanicId } from './knowledge.js';

const checkedAt = '2026-10-11';
export const KNOWLEDGE_SOURCES: readonly KnowledgeSource[] = [
  {
    id: 'official-modes', title: 'Supercell 官方游戏介绍',
    url: 'https://play.google.com/store/apps/details?id=com.supercell.brawlstars&hl=en',
    publisher: 'Supercell', checkedAt, rightsStatus: 'conditional-policy',
    allowedUses: ['original-facts'],
    rightsNote: '用于核验模式目标。仅发布自行编写的简短事实描述；不复制商店文案、图片或视频。遵守 Fan Content Policy。',
  },
  {
    id: 'official-update', title: '官方 Release Notes · August 2026（含后续修订）',
    url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/',
    publisher: 'Supercell', checkedAt, rightsStatus: 'conditional-policy',
    allowedUses: ['original-facts'],
    rightsNote: '核对 Poco 的支援定位与 El Primo 的坦克定位。不录入伤害、胜率、装备强度，也不宣称已核验当前客户端全部改动。',
  },
  {
    id: 'brawlapi-reference', title: 'BrawlAPI / Brawlify · 少量目录事实核对',
    url: 'https://brawlapi.com/', publisher: 'BrawlAPI / Brawlify', checkedAt,
    rightsStatus: 'limited-factual-reference', allowedUses: ['original-facts', 'original-rule'],
    rightsNote: '此来源记录覆盖旧基础包12位英雄的名称/分类、Shelly武器类型和6张经典地图的有限事实。完整目录与布局字段由独立来源记录登记；素材另按CDN说明与官方玩家内容政策登记。原始数据、攻略文案、统计表与视频不随知识包发布，免费访问不代表整库转载或AI用途获许可。',
  },
  {
    id: 'official-june', title: '官方 Release Notes · June 2026（含后续修订）',
    url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-june-2026/',
    publisher: 'Supercell', checkedAt, rightsStatus: 'conditional-policy', allowedUses: ['original-facts'],
    rightsNote: '只核对 Rico 弹射及 Brock 超级技能破坏障碍的机制事实，自行编写简述；不录入数值或转载原文。',
  },
  {
    id: 'official-february', title: '官方 Release Notes · February 2026（含后续修订）',
    url: 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-february-2026/',
    publisher: 'Supercell', checkedAt, rightsStatus: 'conditional-policy', allowedUses: ['original-facts'],
    rightsNote: '只核对 Nita 熊召唤机制，不假定已装备 Hyper Bear 或其他装备；不录入数值。',
  },
  {
    id: 'official-colt', title: '官方 Buffies 设计介绍 · Colt',
    url: 'https://supercell.com/en/games/brawlstars/blog/news/new-power-brawl-pass-changes-and-a-new-starr-drop-2/',
    publisher: 'Supercell', checkedAt, rightsStatus: 'conditional-policy', allowedUses: ['original-facts'],
    rightsNote: '只核对 Colt 连续投射物攻击与超级技能弹道，不把 Gadget 或 Buffie 额外效果当作默认已装备能力。',
  },
  {
    id: 'project-rules', title: 'BP Helper 原创地图与组合规则（当前 v0.5.0）',
    url: 'https://github.com/XuRiddle/BP-Helper', publisher: 'BP Helper', checkedAt,
    rightsStatus: 'original', allowedUses: ['original-facts', 'original-rule', 'adaptation', 'ai-input', 'training'],
    rightsNote: '项目自行编写的角色互补、地图条件和熟练度规则。权重为开发假设，尚无对战样本或职业玩家验证；不代表当前 Meta。',
  },
];

const facts = (sourceIds: readonly string[], note: string): Evidence => ({
  sourceIds, checkedAt, review: 'source-checked', kind: 'original-facts', note,
});
const layout = (id: string): Evidence => ({
  sourceIds: ['brawlapi-reference', 'project-rules'], checkedAt, review: 'source-checked', kind: 'original-rule',
  note: `2026-10-11 查看 https://cdn.brawlify.com/maps/regular/${id}.png 后自行归纳。属于该图像的经典布局参考，未核验当前客户端、当前轮换或国服版本；地图图片不随项目发布。`,
});
const mechanic = (id: MechanicId, name: string, condition: string, source: string, note: string) => ({
  id, name, condition, evidence: facts([source], note),
});
const mechanics: Record<string, BrawlerKnowledgeMechanics> = {
  '16000000': [mechanic('shotgun', '霰弹武器', '贴近机会需按本局技能与地形确认', 'brawlapi-reference', '当前 Shelly 目录描述明确提及 shotgun；对近距离与草丛的加减分是项目对该武器类型的原创假设，不是射程或秒伤测量。')],
  '16000001': [mechanic('line-fire', '连续投射物', '需要瞄准并命中连续攻击', 'official-colt', '官方设计介绍涉及主攻击连续命中与超级技能弹道；这里只归纳攻击方式，不录入命中率、伤害或装备额外效果。')],
  '16000003': [mechanic('terrain-break', '破坏障碍', '超级技能准备好且障碍可被破坏时', 'official-june', 'Brock 的 Rocket Rain 超级技能说明包含破坏障碍；不是无条件自动开墙。')],
  '16000004': [mechanic('ricochet', '弹射投射物', '有可利用墙面且能瞄准弹射路线时', 'official-june', 'Rico 官方描述确认主攻击与超级技能的反弹机制；不默认具备星徽加成。')],
  '16000007': [mechanic('summon', '召唤炮台', '超级技能准备好，炮台能够存活并攻击时', 'official-update', '官方平衡条目记载 Jessie 的 Super Turret；只保留炮台机制，不录入伤害。')],
  '16000008': [mechanic('summon', '召唤熊', '超级技能准备好，召唤物能够接近目标时', 'official-february', '官方 Nita 条目确认熊与召唤机制；不默认具备 Hyper Bear 的攻速效果。')],
  '16000010': [mechanic('jump', '跃进', '超级技能准备好且落点安全时', 'official-update', '官方 El Primo 超级技能及跳跃说明；不默认具备 Buffie 效果。')],
  '16000013': [mechanic('healing', '队伍治疗', '队友在技能可覆盖范围内时', 'official-update', '官方 Poco 条目确认治疗与支援机制；不录入治疗量或额外装备效果。')],
};
type BrawlerKnowledgeMechanics = KnowledgePack['brawlers'][number]['mechanics'];
const brawler = (id: string, name: string, role: BrawlerRole, official = false) => ({
  id, name, role,
  mechanics: mechanics[id] ?? [],
  evidence: facts(official ? ['brawlapi-reference', 'official-update'] : ['brawlapi-reference'],
    `2026-10-11 对照 https://api.brawlapi.com/v1/brawlers/${id} 的名称和 class；只使用定位分类，不推断具体射程、技能数值、装备或克制关系。`),
});

export const GLOBAL_STARTER_PACK: KnowledgePack = {
  context: {
    region: 'global', patchId: 'live-patch-unverified', seasonId: 'live-season-unverified',
    rulesetId: 'ordinary-3v3-no-modifiers', knowledgeVersion: 'global-basics-2026-10-11.1', engineVersion: '0.2.0',
  },
  checkedAt, recheckAfter: '2026-11-10',
  coverageNote: '国际服基础参考：3 个普通 3v3 模式、6 张经典布局、12 位英雄定位及部分有出处的基础机制。无当前轮换保证、完整技能/装备评分、对手克制、胜率或 Meta 排名。请以本局客户端为准；国服知识包另行核验。',
  sources: KNOWLEDGE_SOURCES,
  strategyEvidence: {
    sourceIds: ['project-rules'], checkedAt, review: 'source-checked', kind: 'original-rule',
    note: '依据模式目标和粗粒度角色定位编写组合规则；地图权重、互补项、惩罚和熟练度分均为原创启发式假设，未做实战效果验证。',
  },
  modes: [
    { id: 'gem-grab', name: '宝石争霸', englishName: 'Gem Grab', objective: '围绕宝石区域协作，保护持有宝石的队友与撤退路线。', evidence: facts(['official-modes'], '以官方模式介绍核对宝石争夺和持有目标；此句为项目原创简述。') },
    { id: 'brawl-ball', name: '乱斗足球', englishName: 'Brawl Ball', objective: '控制通道、配合推进，把球送入对方球门。', evidence: facts(['official-modes'], '以官方模式介绍核对进球目标；此句为项目原创简述。') },
    { id: 'heist', name: '金库攻防', englishName: 'Heist', objective: '分配进攻与回防，兼顾对方金库和己方金库。', evidence: facts(['official-modes'], '以官方模式介绍核对双方金库目标；此句为项目原创简述。') },
  ],
  maps: [
    { id: '15000007', name: 'Hard Rock Mine', modeId: 'gem-grab', terrain: { openness: 1, walls: 1, bushes: 2 }, layoutNote: '中区有活动空间，两侧与后方存在较多草丛和分隔墙。', referenceUrl: 'https://brawlify.com/maps/15000007', evidence: layout('15000007') },
    { id: '15000008', name: 'Crystal Arcade', modeId: 'gem-grab', terrain: { openness: 1, walls: 1, bushes: 1 }, layoutNote: '中央与通道较开阔，侧面分布墙块和草丛。', referenceUrl: 'https://brawlify.com/maps/15000008', evidence: layout('15000008') },
    { id: '15000050', name: 'Sneaky Fields', modeId: 'brawl-ball', terrain: { openness: 0, walls: 2, bushes: 2 }, layoutNote: '中部密集草丛与多段墙体，会压缩可见的推进路线。', referenceUrl: 'https://brawlify.com/maps/15000050', evidence: layout('15000050') },
    { id: '15000051', name: 'Super Beach', modeId: 'brawl-ball', terrain: { openness: 1, walls: 2, bushes: 1 }, layoutNote: '通道被多处墙体分隔，草丛主要在侧路及局部掩体附近。', referenceUrl: 'https://brawlify.com/maps/15000051', evidence: layout('15000051') },
    { id: '15000019', name: 'Safe Zone', modeId: 'heist', terrain: { openness: 2, walls: 1, bushes: 1 }, layoutNote: '中段留出较长的开放通道，金库附近存在草丛、墙体和水域。', referenceUrl: 'https://brawlify.com/maps/15000019', evidence: layout('15000019') },
    { id: '15000053', name: 'Hot Potato', modeId: 'heist', terrain: { openness: 0, walls: 2, bushes: 2 }, layoutNote: '中部连续草丛与分散墙体形成较多贴近和绕行路线。', referenceUrl: 'https://brawlify.com/maps/15000053', evidence: layout('15000053') },
  ],
  brawlers: [
    brawler('16000000', 'Shelly', 'damage'), brawler('16000001', 'Colt', 'damage'),
    brawler('16000002', 'Bull', 'tank'), brawler('16000003', 'Brock', 'marksman'),
    brawler('16000004', 'Rico', 'damage'), brawler('16000006', 'Barley', 'artillery'),
    brawler('16000007', 'Jessie', 'controller'), brawler('16000008', 'Nita', 'damage'),
    brawler('16000010', 'El Primo', 'tank', true), brawler('16000013', 'Poco', 'support', true),
    brawler('16000015', 'Piper', 'marksman'), brawler('16000029', 'Bea', 'marksman'),
  ],
};
