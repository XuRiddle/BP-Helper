import type { Region, VersionContext } from './index.js';
import { lineupSize } from './modes.js';
import { checkEvidence, type BrawlerKnowledge, type BrawlerRole, type Comfort, type KnowledgePack, type MapKnowledge, type MapTerrain, type ModeId } from './knowledge.js';

export interface PoolEntry { brawlerId: string; comfort: Comfort }
export interface TeamRequest {
  region: Region;
  modeId: ModeId;
  mapId: string;
  pool: readonly PoolEntry[];
  lockedIds: readonly string[];
  asOf: string;
  terrain?: MapTerrain;
  terrainConfirmed?: boolean;
  limit?: number;
}
export interface ScorePart { label: string; points: number; explanation: string }
export interface TeamMember { brawler: BrawlerKnowledge; assignment: string }
export interface TeamRecommendation {
  id: string;
  members: readonly TeamMember[];
  score: number;
  breakdown: readonly ScorePart[];
  plan: string;
  risks: readonly string[];
  sourceIds: readonly string[];
}
export type RecommendationResult =
  | { status: 'ok'; context: VersionContext; teams: readonly TeamRecommendation[]; evaluatedCount: number; warnings: readonly string[] }
  | { status: 'blocked'; code: 'region' | 'knowledge' | 'request' | 'pool'; message: string };

const comfortPoints: Readonly<Record<Comfort, number>> = { learning: 0, comfortable: 2, practiced: 4 };
const compareId = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const dateIsValid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(`${value}T00:00:00Z`))
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const terrainIsValid = (terrain: MapTerrain) => [terrain.openness, terrain.walls, terrain.bushes]
  .every(value => Number.isInteger(value) && value >= 0 && value <= 2);

interface ModeRule {
  weights: Partial<Record<BrawlerRole, number>>;
  explanation: string;
  priority: readonly BrawlerRole[];
  assignments: readonly string[];
  plan: string;
}
const MODE_RULES: Readonly<Record<ModeId, ModeRule>> = {
  'brawl-hockey': {
    weights: { controller: 4, damage: 3, tank: 2, support: 2 },
    explanation: '争取冰球路线、接球空间与回防；不模拟滑行速度或球门碰撞。',
    priority: ['controller', 'damage', 'tank', 'marksman', 'support', 'assassin', 'artillery'],
    assignments: ['中区争球 · 封堵球路', '侧路接应 · 创造射门角度', '回防保护 · 争取二次球'],
    plan: '约定争球、侧路接应与回防，观察冰球滑行方向再推进；不把三人全部压到球的同一侧。',
  },
  wipeout: {
    weights: { marksman: 4, damage: 3, controller: 3, support: 2 },
    explanation: '通过淘汰得分，兼顾交叉输出、保护与自身存活，不使用赏金星数权重。',
    priority: ['marksman', 'damage', 'controller', 'support', 'artillery', 'assassin', 'tank'],
    assignments: ['安全输出 · 争取淘汰', '侧路牵制 · 形成交叉火力', '保护接应 · 减少失分'],
    plan: '保持交叉火力与接应距离，领先时减少孤立追击；根据积分和剩余时间决定推进幅度。',
  },
  'brawl-ball-5v5': {
    weights: { tank: 4, controller: 3, damage: 3, support: 2 },
    explanation: '五人分工覆盖推进、两侧压力、续航和回防；不根据三人组合直接增加两个英雄。',
    priority: ['tank', 'controller', 'damage', 'marksman', 'support', 'assassin', 'artillery'],
    assignments: ['推进接应 · 争取传球空间', '侧路压力 · 覆盖一侧', '另一侧协作 · 分散防守', '交叉接应 · 留意退路', '后方协作 · 留意回防'],
    plan: '五人约定推进、两侧与回防职责；按横向球门和实际通道重新分配站位，避免全部追球。',
  },
  'knockout-5v5': {
    weights: { marksman: 4, controller: 3, support: 3, damage: 2, artillery: 2 },
    explanation: '五人回合淘汰优先覆盖安全输出、接应与侧路；特殊强化和人数变化不作数值预测。',
    priority: ['marksman', 'damage', 'controller', 'support', 'artillery', 'assassin', 'tank'],
    assignments: ['一侧输出 · 保持安全距离', '另一侧输出 · 交叉压力', '中区控制 · 创造空间', '保护接应 · 保持存活', '机动协作 · 留意残局'],
    plan: '五人分散形成可接应的火力，观察存活人数与缩圈后收拢；本参考不利用未建模的特殊增益设计牺牲战术。',
  },
  duels: {
    weights: { damage: 3, marksman: 3, assassin: 2, controller: 2, artillery: 2 },
    explanation: '个人单挑按每位英雄的地图适配与攻击方式覆盖分析，不计队友治疗或协作互补。',
    priority: ['damage', 'marksman', 'controller', 'assassin', 'artillery', 'tank', 'support'],
    assignments: ['第1位出场 · 首发', '第2位出场 · 首发落败后接替', '第3位出场 · 最后备选'],
    plan: '三位英雄属于同一玩家并依次出场。固定名单按填写顺序保留，未固定部分按本图规则适配排序；没有预测对方出场或技能继承。',
  },
  'gem-grab': {
    weights: { controller: 4, support: 3, marksman: 2, damage: 2 },
    explanation: '优先补齐控场、保护和输出分工，围绕宝石目标协作。',
    priority: ['controller', 'support', 'marksman', 'damage', 'tank', 'artillery', 'assassin'],
    assignments: ['中路协作 · 宝石区域', '边路压力 · 争取空间', '另一侧支援 · 保护撤退'],
    plan: '先分配中路与两侧任务，再根据存活和站位决定谁持有宝石；领先时一起保护撤退路线。',
  },
  'brawl-ball': {
    weights: { tank: 4, controller: 3, damage: 2, support: 2 },
    explanation: '优先补齐前压、控场与边路输出，配合推进和回防。',
    priority: ['tank', 'controller', 'damage', 'assassin', 'marksman', 'support', 'artillery'],
    assignments: ['前压接应 · 配合推进', '边路协作 · 控住通道', '后方接应 · 留意回防'],
    plan: '先协作争取通道，再传球推进；推进时约定一人留意回防，不把三人全部压在同一路。',
  },
  heist: {
    weights: { damage: 4, artillery: 3, marksman: 2 },
    explanation: '优先保留输出位和通道控制；没有根据技能数值估算实际金库伤害。',
    priority: ['damage', 'marksman', 'artillery', 'assassin', 'controller', 'tank', 'support'],
    assignments: ['进攻协作 · 金库目标', '通道压力 · 创造路线', '支援协作 · 留意回防'],
    plan: '开局约定进攻与回防职责，观察双方金库压力再调整；不要只看对手剩余血量而忽略己方金库。',
  },
  bounty: {
    weights: { marksman: 4, controller: 3, support: 2, damage: 2 },
    explanation: '偏好能从安全位置形成压力和保护队友的角色；没有估算实际击杀或存活概率。',
    priority: ['marksman', 'controller', 'support', 'damage', 'artillery', 'assassin', 'tank'],
    assignments: ['安全输出 · 控制距离', '侧路牵制 · 保护空间', '协作接应 · 留意赏金'],
    plan: '先约定交叉火力和退路；己方赏金较高或领先时减少孤立追击，接近敌人前确认队友能接应。',
  },
  'hot-zone': {
    weights: { controller: 5, support: 3, tank: 2, artillery: 2, damage: 2 },
    explanation: '偏好区域控制、队伍续航和持续压力；内置目标标记区分单区或多区，未估算占领速度。',
    priority: ['controller', 'support', 'tank', 'artillery', 'damage', 'marksman', 'assassin'],
    assignments: ['占区协作 · 保持压力', '通道拦截 · 保护入区', '轮换接应 · 补齐缺口'],
    plan: '先确认热区数量与进区路线，再分配占区和拦截任务；多人热区局按对手位置轮换，不让三人同时离开目标。',
  },
  knockout: {
    weights: { marksman: 4, support: 3, controller: 3, artillery: 2, damage: 2 },
    explanation: '回合内不能复活，优先保留安全输出、保护和控制手段；角色分类不能证明一击能力。',
    priority: ['marksman', 'support', 'controller', 'artillery', 'damage', 'assassin', 'tank'],
    assignments: ['远端压力 · 留意退路', '保护接应 · 保持人数', '侧路协作 · 避免孤立'],
    plan: '开局约定交叉火力和撤退路线；人数领先时保持能互相支援的距离，推进前确认剩余空间与对手位置。',
  },
};

interface HeroFit { brawler: BrawlerKnowledge; map: number; mode: number; mechanic: number; comfort: number; role: number }
// Share the existing map scorer with draft decisions without enumerating three-person teams.
export function assessBrawlerFit(brawler: BrawlerKnowledge, modeId: ModeId, map: MapKnowledge, comfort: Comfort = 'learning') {
  const fit = heroFit(brawler, { modeId, pool: [{ brawlerId: brawler.id, comfort }] }, map.terrain, map);
  return { map: fit.map, mode: fit.mode, mechanic: fit.mechanic, comfort: fit.comfort, total: fit.map + fit.mode + fit.mechanic + fit.comfort };
}
const roles: readonly BrawlerRole[] = ['damage', 'tank', 'marksman', 'artillery', 'controller', 'assassin', 'support'];
const distinctCounts = Array.from({ length: 128 }, (_, mask) => roles.reduce((sum, _, index) => sum + ((mask >> index) & 1), 0));
function heroFit(b: BrawlerKnowledge, request: Pick<TeamRequest, 'modeId' | 'pool'>, terrain: MapTerrain, map: MapKnowledge): HeroFit {
  const has = (id: BrawlerKnowledge['mechanics'][number]['id']) => b.mechanics.some(m => m.id === id) ? 1 : 0;
  const p = b.profile, m = map.profile;
  let mapScore = (b.role === 'marksman' ? terrain.openness * 3 : 0) + (b.role === 'artillery' ? terrain.walls * 4 : 0)
    + (b.role === 'tank' ? terrain.bushes * 3 - terrain.openness * 3 : 0);
  let mechanic = has('ricochet') * terrain.walls * 3 + has('line-fire') * terrain.openness * 2
    + has('shotgun') * (terrain.bushes * 2 - terrain.openness * 3)
    + (request.modeId === 'heist' ? has('line-fire') * 3 + has('summon') * 3 - has('shotgun') * 4 : 0)
    + (request.modeId === 'gem-grab' ? has('summon') * 2 : 0)
    + (['brawl-ball', 'brawl-ball-5v5', 'brawl-hockey'].includes(request.modeId) ? has('terrain-break') * 2 + has('jump') * 2 : 0);
  if (p && m) {
    mapScore = p.range === 'long' ? terrain.openness * 4 + (m.longestSightline >= 23 ? 3 : 0) - (m.centralWallsPercent >= 25 ? 2 : 0)
      : p.range === 'short' ? terrain.bushes * 3 + terrain.walls * 2 - terrain.openness * 5 - (m.longestSightline >= 23 ? 2 : 0)
        : terrain.openness + terrain.bushes;
    if (p.indirect) mapScore += terrain.walls * 4 + (m.permanentWallsPercent > 0 ? 2 : 0) - terrain.openness * 2;
    if (p.waterWalk && m.waterPercent > 0) mapScore += 3;
    if (p.distanceDamage === 'falloff') mapScore -= terrain.openness * 3 + (m.longestSightline >= 23 ? 2 : 0);
    if (p.range === 'short' && m.largestBushPercent >= 25 && m.bushesPercent >= 12) mapScore += 3;
    mechanic = (p.ricochet ? terrain.walls * 3 + (m.chokePercent >= 15 ? 2 : 0) : 0)
      + (p.piercing && m.chokePercent >= 15 ? 2 : 0) + (p.wallPass ? terrain.walls * 2 : 0)
      + (p.burstLine ? terrain.openness : 0)
      + (p.summon && ['hot-zone', 'gem-grab'].includes(request.modeId) ? 2 : 0)
      + (request.modeId === 'heist' ? (p.burstLine ? 3 : 0) + (p.summon ? 1 : 0) - (has('shotgun') ? 2 : 0) : 0)
      + (['brawl-ball', 'brawl-ball-5v5', 'brawl-hockey'].includes(request.modeId) ? has('terrain-break') * 2 + (p.mobility ? 2 : 0) : 0);
  }
  const weight = MODE_RULES[request.modeId].weights[b.role] ?? 0;
  return { brawler: b, map: mapScore, mode: p && m ? Math.min(2, Math.ceil(weight / 2)) : weight, mechanic,
    comfort: comfortPoints[request.pool.find(entry => entry.brawlerId === b.id)!.comfort], role: roles.indexOf(b.role) };
}
function teamTerms(team: readonly HeroFit[], terrain: MapTerrain, modeId: ModeId, modern: boolean) {
  const count = (role: number) => team.reduce((sum, fit) => sum + +(fit.role === role), 0);
  const mask = team.reduce((mask, fit) => mask | (1 << fit.role), 0);
  const distinct = distinctCounts[mask]!;
  const damage = count(0), tank = count(1), range = count(2), control = count(4), support = count(6);
  if (modeId === 'duels') return { complement: distinct * 2, penalty: distinct === 1 ? -3 : 0 };
  const complement = modern ? distinct * 2 + (support && (tank || count(5)) ? 2 : 0)
    : distinct * 4 + (support && tank ? 4 : 0) + (control && range ? 3 : 0);
  const penalty = (distinct === 1 ? -7 : 0) + (damage + range === 0 ? -10 : 0)
    + (tank >= 2 && terrain.openness === 2 ? -8 : 0) + (range === team.length ? -5 : 0)
    + (terrain.bushes === 2 && tank + control === 0 ? -4 : 0)
    + (modeId === 'heist' && damage === 0 ? -6 : 0) + (!modern && modeId === 'hot-zone' && control === 0 ? -4 : 0);
  return { complement, penalty };
}

function evaluateTeam(team: readonly BrawlerKnowledge[], request: TeamRequest, terrain: MapTerrain, pack: KnowledgePack): TeamRecommendation {
  const count = (role: BrawlerKnowledge['role']) => team.filter(brawler => brawler.role === role).length;
  const has = (mechanic: BrawlerKnowledge['mechanics'][number]['id']) => team.filter(brawler => brawler.mechanics.some(item => item.id === mechanic)).length;
  const damage = count('damage'), range = count('marksman'), tank = count('tank');
  const control = count('controller'), support = count('support'), artillery = count('artillery');
  const distinct = new Set(team.map(brawler => brawler.role)).size;
  const breakdown: ScorePart[] = [];
  const add = (label: string, points: number, explanation: string) => { breakdown.push({ label, points, explanation }); };

  // All weights below are explicit project heuristics, not estimated win probabilities.
  const map = pack.maps.find(candidate => candidate.id === request.mapId)!;
  const modern = Boolean(map.profile && team.every(b => b.profile));
  const fits = team.map(b => heroFit(b, request, terrain, map));
  const terms = teamTerms(fits, terrain, request.modeId, modern);
  add('地图条件', fits.reduce((sum, fit) => sum + fit.map, 0), modern
    ? team.map((b, i) => `${b.name} ${fits[i]!.map >= 0 ? '+' : ''}${fits[i]!.map}`).join('；') + '。按主攻击相对距离、距离伤害衰减、掩体、连通草区、长直线与走水能力匹配；最大攻击距离不等于有效远距输出，几何分析不等于对战强度。'
    : '规则偏好开阔地图的射手、墙体地图的投掷位，以及有草丛掩护的坦克；每位英雄的实际射程和技能另需核对。');
  const rule = MODE_RULES[request.modeId];
  add('模式目标', fits.reduce((sum, fit) => sum + fit.mode, 0), rule.explanation);
  add(request.modeId === 'duels' ? '出战能力覆盖' : '角色互补', terms.complement, request.modeId === 'duels' ? '不同定位只表示更多基础攻击方式，不计队伍治疗、坦克与支援等协作加分。' : modern ? '定位互补只占小部分；支援与前排获得有限接应分，不再单独奖励“控场+射手”。同类英雄按基础能力分别评价。' : '不同角色获得互补分，坦克与支援、控场与射手再获得组合分；同类英雄的完整技能差异尚未建模。');
  add('基础机制', fits.reduce((sum, fit) => sum + fit.mechanic, 0),
    '原创规则考虑弹射墙面、连续命中、霰弹接近和召唤物压力；能力是否能发挥仍取决于超级技能、命中、存活与地形，不估算实际伤害。');
  add('你的熟练度', team.reduce((sum, brawler) => sum + comfortPoints[request.pool.find(entry => entry.brawlerId === brawler.id)!.comfort], 0),
    '刚接触 / 能熟练使用 / 很熟悉，分别计 0 / 2 / 4 分；由你自行填写。');

  const risks: string[] = [];
  const duel = request.modeId === 'duels', penalty = terms.penalty;
  if (distinct === 1) risks.push('英雄定位相同，应对手段可能较单一。');
  if (!duel && damage + range === 0) risks.push('缺少明确的输出或射手位；仅靠职业分类无法确认伤害是否足够。');
  if (!duel && tank >= 2 && terrain.openness === 2) risks.push('开阔布局配多位坦克，接近对手可能更依赖掩护与配合。');
  if (!duel && range === team.length) risks.push('全射手阵容缺少其他职责，对近身压力需自行评估。');
  if (!duel && terrain.bushes === 2 && tank + control === 0) risks.push('草丛较多但没有坦克或控场位，请特别确认探草和近身防护手段。');
  if (request.modeId === 'heist' && damage === 0) risks.push('没有输出分类英雄，需额外确认金库输出能力；分类不能替代实际秒伤。');
  if (request.modeId === 'hot-zone' && control === 0) risks.push('请约定持续占区和阻拦对方进入的英雄；职业标签本身不能证明控区能力。');
  if (['knockout', 'knockout-5v5'].includes(request.modeId)) risks.push('回合内被淘汰不能立即复活；特殊增益未建模，不据此判断牺牲或残局收益。');
  if (duel) risks.push('三位依次出场，不计队友协作；大招与技能继承、对方出场顺序及逐轮克制尚未模拟。');
  if (request.modeId === 'bounty') risks.push('击败对手与保护己方赏金都影响目标；不能只按击杀数评价一局表现。');
  if (artillery > 0) risks.push(duel ? '投掷英雄单挑时无法依靠队友保护；墙体若被破坏，需要自行调整路线与距离。' : '投掷位需要队友协助保护；墙体若可被破坏，应随局势改变站位。');
  if (has('terrain-break') > 0 && (has('ricochet') > 0 || artillery > 0)) risks.push('开墙可能削弱弹射或投掷位的掩护；先约定哪些墙需要保留。');
  for (const brawler of team) for (const mechanic of brawler.mechanics) {
    if (duel && mechanic.id === 'healing') risks.push(`${brawler.name}的队友治疗作用不计为单挑优势；自身续航需另按实际技能核对。`);
    else risks.push(`${brawler.name} · ${mechanic.name}：${mechanic.condition}。`);
  }
  if (map.profile?.unknownCodes.length) risks.push('此布局含尚未解释的特殊实体：' + map.profile.unknownCodes.join('、') + '；机关效果和动态路径需在客户端确认。');
  for (const brawler of team) if (brawler.profile?.multiForm) risks.push(`${brawler.name}含替代技能或形态，当前只评价基础主攻击与超级技能。`);
  for (const brawler of team) if (brawler.profile?.distanceDamage === 'falloff') risks.push(`${brawler.name}的基础投射物伤害随距离下降，不能把最大攻击距离当成稳定远程输出能力。`);
  for (const brawler of team) if (brawler.profile?.distanceDamage === 'growth') risks.push(`${brawler.name}的基础投射物伤害随距离上升，贴身应对与命中仍需另外判断。`);
  risks.push('对手阵容未知；等级、装备、Buffies、完整形态与当前平衡强度未进入评分。');
  add('缺口与风险', penalty, duel ? '仅对单一定位覆盖扣分，不套用队伍缺口或协作规则。' : '对定位单一、输出缺口、开阔地图多坦克、全射手或高草丛覆盖缺口扣分。');

  const priority = rule.priority;
  const ordered = duel ? [...team].sort((a, b) => {
    const ai = request.lockedIds.indexOf(a.id), bi = request.lockedIds.indexOf(b.id);
    if (ai >= 0 || bi >= 0) return (ai < 0 ? team.length : ai) - (bi < 0 ? team.length : bi);
    const total = (id: string) => { const f = fits.find(f => f.brawler.id === id)!; return f.map + f.mode + f.mechanic + f.comfort; };
    return total(b.id) - total(a.id) || compareId(a.id, b.id);
  }) : [...team].sort((a, b) => priority.indexOf(a.role) - priority.indexOf(b.role) || compareId(a.id, b.id));
  const mode = pack.modes.find(candidate => candidate.id === request.modeId)!;
  const sourceIds = [...new Set([...pack.strategyEvidence.sourceIds, ...map.evidence.sourceIds, ...mode.evidence.sourceIds,
    ...team.flatMap(brawler => [...brawler.evidence.sourceIds, ...brawler.mechanics.flatMap(mechanic => mechanic.evidence.sourceIds)])])].sort(compareId);
  return {
    id: team.map(brawler => brawler.id).sort(compareId).join('-'),
    members: ordered.map((brawler, index) => ({ brawler, assignment: rule.assignments[index]! })),
    score: breakdown.reduce((sum, part) => sum + part.points, 0), breakdown,
    plan: map.profile ? `${rule.plan} ${map.profile.tactics[0]}${map.profile.zoneCount > 1 ? ' 多区先分配驻守与机动位。' : ''}` : rule.plan, risks, sourceIds,
  };
}

export function recommendTeams(request: TeamRequest, pack: KnowledgePack | null): RecommendationResult {
  const blocked = (code: Extract<RecommendationResult, { status: 'blocked' }>['code'], message: string): RecommendationResult => ({ status: 'blocked', code, message });
  if (!pack || request.region !== pack.context.region) return blocked('region', '所选服务器没有对应的知识包，暂不生成推荐。');
  if (!dateIsValid(request.asOf)) return blocked('request', '核查日期格式无效。');
  if (!dateIsValid(pack.checkedAt) || !dateIsValid(pack.recheckAfter)
    || request.asOf < pack.checkedAt || request.asOf >= pack.recheckAfter) {
    return blocked('knowledge', '知识包已到复核日期，或本次日期不在参考范围内；请先核查资料再发布新版本。');
  }
  const mode = pack.modes.find(candidate => candidate.id === request.modeId);
  const map = pack.maps.find(candidate => candidate.id === request.mapId);
  if (!mode || !map || map.modeId !== mode.id) return blocked('request', '请选择属于当前模式的地图。');
  if (!Object.hasOwn(MODE_RULES, mode.id)) return blocked('request', '当前模式尚无参考规则。');
  const size = lineupSize(mode.id);
  if (map.terrainReview === 'player-required' && (!request.terrain || request.terrainConfirmed !== true)) {
    return blocked('request', '此地图尚未评审布局，请按本局填写地形并确认后生成组合。');
  }
  const terrain = request.terrain ?? map.terrain;
  if (!terrainIsValid(terrain) || (request.limit !== undefined && (!Number.isInteger(request.limit) || request.limit < 1 || request.limit > 5))) {
    return blocked('request', '地图特征或返回数量无效。');
  }
  if (request.lockedIds.length > size || new Set(request.lockedIds).size !== request.lockedIds.length
    || new Set(request.pool.map(entry => entry.brawlerId)).size !== request.pool.length) {
    return blocked('pool', `本模式至多固定${size}位，英雄池和固定名单不能重复。`);
  }
  const available: BrawlerKnowledge[] = [];
  for (const entry of request.pool) {
    const brawler = pack.brawlers.find(candidate => candidate.id === entry.brawlerId);
    if (!brawler || !Object.hasOwn(comfortPoints, entry.comfort)) return blocked('pool', '英雄池含未知英雄或熟练度。');
    available.push(brawler);
  }
  if (available.length < size) return blocked('pool', `本模式至少需要${size}位可用英雄。`);
  if (request.lockedIds.some(id => !available.some(brawler => brawler.id === id))) return blocked('pool', '固定英雄必须在可用英雄池中。');
  for (const evidence of [pack.strategyEvidence, mode.evidence, map.evidence,
    ...available.flatMap(brawler => [brawler.evidence, ...brawler.mechanics.map(mechanic => mechanic.evidence)])]) {
    if (evidence.review === 'assumption-reviewed' && (!pack.referenceBasis || pack.context.region !== 'cn')) return blocked('knowledge', '参考假设没有对应的国服版本说明。');
    const issue = checkEvidence(evidence, pack.sources);
    if (issue) return blocked('knowledge', issue);
  }

  interface Candidate { id: string; fits: readonly HeroFit[]; score: number; composition: number }
  const groups = new Map<number, Candidate[]>();
  const sorted = [...available].sort((a, b) => compareId(a.id, b.id)).map(b => heroFit(b, request, terrain, map));
  const fixed = sorted.filter(f => request.lockedIds.includes(f.brawler.id));
  let others = sorted.filter(f => !request.lockedIds.includes(f.brawler.id));
  const searchLimited = size === 5 && size - fixed.length >= 3 && others.length > 32;
  if (searchLimited) {
    // Keep map fit and role coverage while bounding five-player search in the browser.
    const ranked = [...others].sort((a, b) => (b.map + b.mode + b.mechanic + b.comfort) - (a.map + a.mode + a.mechanic + a.comfort) || compareId(a.brawler.id, b.brawler.id));
    const ids = new Set([...ranked.slice(0, 18), ...roles.flatMap((_, role) => ranked.filter(f => f.role === role).slice(0, 2))].map(f => f.brawler.id));
    others = others.filter(f => ids.has(f.brawler.id));
  }
  const modern = Boolean(map.profile && sorted.every(f => f.brawler.profile));
  let evaluatedCount = 0;
  const selected = [...fixed];
  const rank = (a: Candidate, b: Candidate) => b.score - a.score || compareId(a.id, b.id);
  function enumerate(start: number): void {
    if (selected.length !== size) {
      for (let i = start; i <= others.length - (size - selected.length); i++) { selected.push(others[i]!); enumerate(i + 1); selected.pop(); }
      return;
    }
    evaluatedCount++;
    const terms = teamTerms(selected, terrain, request.modeId, modern);
    const score = selected.reduce((sum, f) => sum + f.map + f.mode + f.mechanic + f.comfort, terms.complement + terms.penalty);
    const composition = selected.map(f => f.role).sort((a, b) => a - b).reduce((value, role) => value * 8 + role, 0);
    const group = groups.get(composition) ?? [];
    // Keep eight highest-scoring alternatives per role composition within the stated search pool.
    // This bounds allocations and detailed explanations when the roster grows to 100+.
    if (group.length === 8 && score < group[7]!.score) return;
    const candidate = { id: selected.map(f => f.brawler.id).sort(compareId).join('-'), fits: [...selected], score, composition };
    group.push(candidate); group.sort(rank); if (group.length > 8) group.pop();
    groups.set(composition, group);
  }
  enumerate(0);
  const candidates = [...groups.values()].flat();
  candidates.sort((a, b) => b.score - a.score || compareId(a.id, b.id));
  // Prefer different role compositions so three cards are not only marksman substitutions.
  const limit = request.limit ?? 3;
  const picked: Candidate[] = [];
  const compositions = new Set<number>();
  for (const candidate of candidates) {
    const overlap = picked.some(other => candidate.fits.filter(f => !request.lockedIds.includes(f.brawler.id) && other.fits.some(o => o.brawler.id === f.brawler.id)).length > size - 2);
    const repeatedAnchor = candidate.fits.some(f => !request.lockedIds.includes(f.brawler.id) && picked.filter(other => other.fits.some(o => o.brawler.id === f.brawler.id)).length >= 2);
    if (!compositions.has(candidate.composition) && !overlap && !repeatedAnchor) { picked.push(candidate); compositions.add(candidate.composition); }
    if (picked.length === limit) break;
  }
  for (const candidate of candidates) {
    if (picked.length === limit) break;
    if (!picked.some(team => team.id === candidate.id)) picked.push(candidate);
  }
  const teams = picked.map(candidate => {
    const team = evaluateTeam(candidate.fits.map(f => f.brawler), request, terrain, pack);
    return pack.referenceBasis ? { ...team, risks: ['国服前一版参考估算：布局与基础能力借用国际服资料；国服独立平衡和本局适用性仍需确认。', ...team.risks] } : team;
  });
  teams.sort((a, b) => b.score - a.score || compareId(a.id, b.id));
  return {
    status: 'ok', context: { ...pack.context }, teams, evaluatedCount,
    warnings: [pack.coverageNote, '分数仅用于相同设置下的相对排序，不是胜率、职业推荐或最佳阵容证明。',
      searchLimited ? `5v5先保留综合适配前18位及各定位前2位（本次${others.length}位候选），再评估与固定英雄的五人组合；未搜索全部英雄的所有五人组合。` : '完整评估当前英雄池中的合法组合。',
      '分工和打法为项目原创建议，无额外活动修改器；特殊增益与出场技能继承未模拟，请按本局确认。'],
  };
}
