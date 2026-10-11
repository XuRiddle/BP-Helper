import type { VersionContext } from './index.js';
import { checkEvidence, type BrawlerKnowledge, type KnowledgePack, type MapKnowledge } from './knowledge.js';
import { assessBrawlerFit, type PoolEntry } from './recommendation.js';
import { DRAFT_MECHANIC_SOURCES, RANKED_VERSION, draftSlots, nextDraftSlot, validateDraft, type DraftSide, type DraftSlot, type RankedDraft } from './ranked.js';

export interface MatchupAssessment { points: number; reasons: readonly string[] }
const has = (b: BrawlerKnowledge, mechanic: string) => b.mechanics.some(m => m.id === mechanic);
const short = (b: BrawlerKnowledge) => b.profile?.range === 'short';
const mobile = (b: BrawlerKnowledge) => b.profile?.mobility === true;
const indirect = (b: BrawlerKnowledge) => b.profile?.indirect === true;

// Directional, conditional relationships derived from reviewed capabilities, never match win rates.
export function assessMatchup(attacker: BrawlerKnowledge, defender: BrawlerKnowledge, map: MapKnowledge): MatchupAssessment {
  if (!attacker.profile || !defender.profile || attacker.id === defender.id) return { points: 0, reasons: [] };
  let points = 0;
  const reasons: string[] = [];
  const add = (value: number, text: string) => { points += value; reasons.push(text); };
  if (attacker.profile.range === 'long' && short(defender) && map.terrain.openness >= 1) add(3, `对${defender.name}有距离压力：保持开阔射线与退路，不能让其成功贴近。`);
  if (indirect(attacker) && !indirect(defender) && !defender.profile.wallPass && !mobile(defender) && map.terrain.walls >= 1) add(3, `可隔墙压迫${defender.name}：依赖保留掩体和准确落点，开墙后优势会下降。`);
  if (mobile(attacker) && (attacker.role === 'assassin' || short(attacker)) && indirect(defender)) add(4, `有机会接近${defender.name}：位移就绪、路线可达且对方保护不足才成立；位移不一定能越墙。`);
  if (mobile(attacker) && attacker.role === 'assassin' && defender.profile.range === 'long' && !mobile(defender)
    && (map.terrain.walls >= 1 || map.terrain.bushes >= 1)) add(2, `可寻找切入${defender.name}的机会：须绕开射线、安全进场，并利用其弹药或保护空窗；未核对防切配装，不能保证近身成功。`);
  if (attacker.profile.piercing && defender.profile.summon) add(2, `可穿透${defender.name}的召唤物压力：需要召唤物与本体落在同一攻击路径，不能据此保证清场。`);
  if (has(attacker, 'shotgun') && (short(defender) || (mobile(defender) && defender.role === 'assassin'))) add(3, `可威慑${defender.name}的近身进场：保留弹药并在有效近距离命中，无法保证击杀。`);
  if (has(attacker, 'terrain-break') && (indirect(defender) || defender.profile.ricochet) && map.profile && map.profile.breakableWallsPercent > 0) add(2, `可拆掉${defender.name}依赖的墙面：需要技能就绪；固定墙不受影响，也要保留己方掩体。`);
  if (attacker.profile.ricochet && short(defender) && map.terrain.walls >= 1) add(2, `可沿墙限制${defender.name}的接近路线：需可利用弹射角度，绕路或拆墙可能化解。`);
  if (attacker.id === '16000039' && defender.role === 'tank') add(4, `可用百分比伤害消耗${defender.name}：需命中并维持距离，护盾、治疗及收割能力须另行判断。`);
  if (attacker.id === '16000035' && (short(defender) || (mobile(defender) && defender.role === 'assassin'))) add(4, `可打断${defender.name}的接近节奏：留好超级技能与退路，控制免疫或技能未就绪时不可依赖。`);
  // Cosmo's movement lock is explicitly described in the latest official release announcement.
  if (attacker.id === '16000109' && mobile(defender)) add(3, `可用移动封锁限制${defender.name}：须装备“望远镜陷阱”、冷却结束且对手处在区域内；这只是配装情景。`);
  return { points: Math.min(8, points), reasons };
}
export interface DraftScorePart { label: string; points: number; explanation: string }
export interface DraftResponse { brawler: BrawlerKnowledge; reasons: readonly string[]; score: number }
export interface DraftCandidate {
  brawler: BrawlerKnowledge;
  score: number;
  breakdown: readonly DraftScorePart[];
  reasons: readonly string[];
  risks: readonly string[];
  responses: readonly DraftResponse[];
  sourceIds: readonly string[];
}
export type DraftAdvice =
  | { status: 'blocked'; message: string }
  | { status: 'ok'; context: VersionContext; target: DraftSlot | null; candidates: readonly DraftCandidate[]; bans: readonly DraftCandidate[];
      risks: readonly string[]; warnings: readonly string[]; evaluatedCount: number };
export interface DraftAdviceRequest { draft: RankedDraft; pool: readonly PoolEntry[]; asOf: string; targetIndex?: number; limit?: number }
const other = (side: DraftSide): DraftSide => side === 'ally' ? 'enemy' : 'ally';
const compare = (a: { score: number; brawler: BrawlerKnowledge }, b: { score: number; brawler: BrawlerKnowledge }) => b.score - a.score || (a.brawler.id < b.brawler.id ? -1 : a.brawler.id > b.brawler.id ? 1 : 0);
function teamRisk(team: readonly BrawlerKnowledge[], map: MapKnowledge): string[] {
  const risks: string[] = [];
  if (team.length >= 2 && team.every(indirect)) risks.push('多个投掷位共用掩体，需特别防范位移切入与拆墙。');
  if (team.length >= 2 && team.every(short) && map.terrain.openness >= 1) risks.push('多人依赖近身，开阔射线可能使进场困难。');
  if (team.length === 3 && new Set(team.map(b => b.role)).size === 1) risks.push('三人定位一致，职责与应对手段可能集中。');
  if (team.some(b => has(b, 'terrain-break')) && team.some(b => indirect(b) || b.profile?.ricochet)) risks.push('拆墙会改变己方投掷或弹射位的作战条件，请先约定保留哪些墙。');
  if (map.modeId === 'heist' && team.length === 3 && !team.some(b => b.role === 'damage')) risks.push('请另行确认金库持续输出；职业标签不能证明实际秒伤。');
  return risks;
}

export function recommendDraft(request: DraftAdviceRequest, pack: KnowledgePack): DraftAdvice {
  const { draft } = request;
  const issue = validateDraft(draft, pack);
  if (issue) return { status: 'blocked', message: issue };
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(request.asOf) && Number.isFinite(Date.parse(request.asOf))
    && new Date(request.asOf).toISOString().slice(0, 10) === request.asOf;
  if (!validDate || request.asOf < pack.checkedAt || request.asOf >= pack.recheckAfter || request.asOf < '2026-10-12' || request.asOf >= '2026-11-10') return { status: 'blocked', message: 'BP 规则或知识已到复核日期，或请求日期无效。' };
  if (request.limit !== undefined && (!Number.isInteger(request.limit) || request.limit < 1 || request.limit > 10)) return { status: 'blocked', message: '推荐数量无效。' };
  if (new Set(request.pool.map(entry => entry.brawlerId)).size !== request.pool.length || request.pool.some(entry => !pack.brawlers.some(b => b.id === entry.brawlerId) || !['learning', 'comfortable', 'practiced'].includes(entry.comfort))) return { status: 'blocked', message: '个人英雄池含未知、重复英雄或无效熟练度。' };
  const map = pack.maps.find(m => m.id === draft.mapId)!;
  const mode = pack.modes.find(m => m.id === map.modeId);
  if (!mode || !map.profile || map.terrainReview === 'player-required') return { status: 'blocked', message: '此地图尚无经过核验的内置布局分析。' };
  for (const evidence of [pack.strategyEvidence, map.evidence, mode.evidence, ...pack.brawlers.flatMap(b => [b.evidence, ...b.mechanics.map(m => m.evidence)])]) {
    if (evidence.review === 'assumption-reviewed' && (!pack.referenceBasis || pack.context.region !== 'cn')) return { status: 'blocked', message: '国服参考假设缺少版本说明。' };
    const sourceIssue = checkEvidence(evidence, pack.sources);
    if (sourceIssue) return { status: 'blocked', message: sourceIssue };
  }
  const mechanicIssue = checkEvidence({ sourceIds: DRAFT_MECHANIC_SOURCES.map(source => source.id), checkedAt: '2026-10-12', review: 'source-checked', kind: 'original-rule',
    note: '条件分析自行编写，只核对百分比伤害、对近身进攻的应对与移动封锁；国服按独立参考假设使用，不填充未经核验的数值。' }, DRAFT_MECHANIC_SOURCES);
  if (mechanicIssue) return { status: 'blocked', message: mechanicIssue };
  const slots = draftSlots(draft);
  const automatic = nextDraftSlot(draft);
  const target = request.targetIndex === undefined ? automatic : slots.find(slot => slot.index === request.targetIndex);
  if (request.targetIndex !== undefined && (!target || draft.phase !== 'pick' || draft.picks[target.index] !== null || (draft.format === 'turn-pick' && target.index !== automatic?.index))) return { status: 'blocked', message: '只能为当前合法选人位置推荐。' };
  const banned = new Set([...draft.bans.ally, ...draft.bans.enemy].filter(Boolean));
  const selected = (side: DraftSide) => slots.filter(slot => slot.side === side && draft.picks[slot.index]).map(slot => pack.brawlers.find(b => b.id === draft.picks[slot.index])!);
  const legal = (b: BrawlerKnowledge, side: DraftSide) => !banned.has(b.id) && (draft.format === 'turn-pick' ? !draft.picks.includes(b.id) : !selected(side).some(pick => pick.id === b.id));
  const fits = new Map(pack.brawlers.map(b => [b.id, assessBrawlerFit(b, map.modeId, map)]));
  const matchups = new Map<string, MatchupAssessment>();
  const matchup = (a: BrawlerKnowledge, b: BrawlerKnowledge) => {
    const key = a.id + ':' + b.id;
    if (!matchups.has(key)) matchups.set(key, assessMatchup(a, b, map));
    return matchups.get(key)!;
  };
  function candidate(b: BrawlerKnowledge, side: DraftSide, slot: DraftSlot | null, ban = false): DraftCandidate {
    const friends = selected(side), opponents = selected(other(side));
    const fit = fits.get(b.id)!;
    const own = side === 'ally' && slot?.teamSlot === draft.mySlot;
    const comfort = own ? assessBrawlerFit(b, map.modeId, map, request.pool.find(entry => entry.brawlerId === b.id)?.comfort ?? 'learning').comfort : 0;
    const favorable = opponents.map(enemy => ({ enemy, assessment: matchup(b, enemy) }));
    const dangerous = opponents.map(enemy => ({ enemy, assessment: matchup(enemy, b) }));
    const counter = favorable.reduce((sum, item) => sum + item.assessment.points, 0);
    const exposure = -dangerous.reduce((sum, item) => sum + item.assessment.points, 0);
    const matchupWeight = opponents.length >= 2 ? 2 : 1;
    const complement = friends.length === 0 ? 0 : friends.some(friend => friend.role === b.role) ? -1 : 2;
    const risks = [...teamRisk([...friends, b], map), ...dangerous.flatMap(item => item.assessment.reasons.map(reason => `${item.enemy.name}：${reason}`))];
    const futureSlots = slots.filter(s => s.side === other(side) && !draft.picks[s.index] && (draft.format !== 'turn-pick' || s.index > (slot?.index ?? -1)));
    const responsePool = futureSlots.length ? pack.brawlers.filter(r => (draft.format !== 'turn-pick' || r.id !== b.id) && legal(r, other(side))) : [];
    const responses = responsePool.map(r => {
      const against = [...friends, b].map(friend => matchup(r, friend));
      const vulnerability = [...friends, b].reduce((sum, friend) => sum + matchup(friend, r).points, 0);
      return { brawler: r, score: fits.get(r.id)!.total + against.reduce((sum, item) => sum + item.points, 0) - vulnerability,
        reasons: against.flatMap(item => item.reasons).slice(0, 2).length ? against.flatMap(item => item.reasons).slice(0, 2) : ['可考虑地图与队友分工；暂未识别直接机制压制，不等于没有克制关系。'] };
    }).sort(compare).slice(0, 3);
    // Only the strongest identified counter among plausible map-fit replies penalizes early exposure.
    const futureRisk = draft.format === 'turn-pick' && responses.length ? -Math.min(6, Math.max(...responses.map(r => matchup(r.brawler, b).points))) : 0;
    const breakdown: DraftScorePart[] = [
      { label: '地图与模式', points: fit.total, explanation: '复用内置布局、相对射程和基础机制匹配，不代表版本强度。' },
      { label: '队友互补', points: complement, explanation: '避免职责重叠；拆墙与依赖掩体的冲突另列提示。' },
      { label: '应对已选对手', points: (counter + exposure) * matchupWeight, explanation: `按成立条件比较双方机制，正负压力都计入；已知${opponents.length}位对手，条件对抗权重为${matchupWeight}。越接近阵容明确的后几手，越重视已知对抗。` },
      { label: '后续被反制风险', points: futureRisk, explanation: futureSlots.length ? '查看地图适配较好的可用回应，保守扣除已识别的反制压力。' : '对方已无后续选位，主要针对已知阵容。' },
      { label: '个人熟练度', points: comfort, explanation: own ? '仅你自己的位置使用普通推荐页中自报的熟练度。' : '队友和对手熟练度未知，不套用你的熟练度。' },
    ];
    const reasons = favorable.flatMap(item => item.assessment.reasons);
    if (reasons.length === 0) reasons.push(`${b.name}的地图匹配分为${fit.total}，再检查职责互补与可用回应；没有可确认的直接机制优势。`);
    if (ban && draft.plannedId) {
      const plan = pack.brawlers.find(hero => hero.id === draft.plannedId)!;
      const threat = matchup(b, plan);
      breakdown.push({ label: '保护计划英雄', points: threat.points * 2, explanation: '计划英雄不是已锁定选人；优先排除能压制它的条件性威胁。' });
      reasons.unshift(...threat.reasons);
    }
    if (ban && draft.firstSide === 'enemy' && draft.format === 'turn-pick') breakdown.push({ label: '对方先手', points: Math.max(0, Math.round(fit.total / 5)), explanation: '对方有第一手时，适度优先封锁地图适配较好的选择。' });
    if (b.profile?.multiForm) risks.push('含替代形态，当前只分析基础字段。');
    const sourceIds = [...new Set([...DRAFT_MECHANIC_SOURCES.map(source => source.id), ...pack.strategyEvidence.sourceIds, ...map.evidence.sourceIds, ...b.evidence.sourceIds,
      ...[...friends, ...opponents, ...responses.map(r => r.brawler)].flatMap(hero => hero.evidence.sourceIds)])].sort();
    return { brawler: b, score: breakdown.reduce((sum, part) => sum + part.points, 0), breakdown, reasons: reasons.slice(0, 4), risks: risks.slice(0, 5), responses, sourceIds };
  }
  const eligible = target ? pack.brawlers.filter(b => legal(b, target.side) && !(target.side === 'ally' && target.teamSlot === draft.mySlot && draft.useMyPool && !request.pool.some(entry => entry.brawlerId === b.id))) : [];
  const candidates = eligible.map(b => candidate(b, target!.side, target!)).sort(compare).slice(0, request.limit ?? 5);
  const bans = draft.phase === 'ban' ? pack.brawlers.filter(b => !banned.has(b.id) && b.id !== draft.plannedId).map(b => candidate(b, 'enemy', null, true)).sort(compare).slice(0, 5) : [];
  const risks = [...teamRisk(selected('ally'), map), ...selected('enemy').flatMap(enemy => selected('ally').flatMap(friend => matchup(enemy, friend).reasons.map(reason => `${enemy.name}：${reason}`))).slice(0, 6)];
  if (target?.side === 'ally' && eligible.length === 0) risks.unshift('此位置没有剩余可用英雄；可修改个人英雄池或关闭限制，记录实际试用英雄。');
  return { status: 'ok', context: { ...pack.context, rulesetId: `${draft.region}-${draft.format}-${RANKED_VERSION}`, engineVersion: 'draft-0.1.0' }, target: target ?? null,
    candidates, bans, risks, evaluatedCount: eligible.length,
    warnings: ['原创条件评分与有限回应情景，不是胜率、当前Meta榜或对手选择概率。', '等级、完整配装、冷却与队友及对手英雄池未知；请按客户端核验可选英雄。',
      ...(draft.format === 'turn-pick' ? [] : ['同时选人不提供真实先后手判断；对手未公开时保持空白。']),
      ...(draft.region === 'cn' ? ['国服使用单独参考假设，布局、基础能力与排位规则未全部实机核验。'] : [])] };
}
