import snapshot from './data/global-brawler-catalog.json';
import { GLOBAL_STARTER_PACK } from './catalog.js';
import type { BrawlerKnowledge, BrawlerProfile, BrawlerRole, Evidence, KnowledgeSource, MechanicId } from './knowledge.js';

export const GAME_DATA_SOURCE: KnowledgeSource = {
  id: 'game-layout-capabilities', title: 'BrawlAPI · 游戏布局与基础能力字段', url: 'https://brawlapi.com/',
  publisher: 'BrawlAPI / Brawlify', checkedAt: '2026-10-12', rightsStatus: 'limited-factual-reference',
  allowedUses: ['original-facts', 'original-rule'],
  rightsNote: '在本次明确的109条英雄目录和194张地图（11个推荐模式）范围内，核对ID、发布标记、分类、基础技能字段及格子属性，发布有限派生事实和自行编写的分析。原始输入留在忽略目录，保留生成日期和哈希；本次仅扩充已缓存的地图派生范围，不发布原始CSV、攻略文案或统计表，不用于AI训练。不视为取得整库或其他用途许可。',
};
const evidence = (note: string): Evidence => ({ sourceIds: [GAME_DATA_SOURCE.id, 'project-rules'], checkedAt: snapshot.checkedAt, review: 'source-checked', kind: 'original-rule', note });
export const GLOBAL_BRAWLER_CATALOG = {
  ...snapshot,
  brawlers: snapshot.brawlers.map(row => {
    if (!['released', 'announced', 'unavailable'].includes(row.status)) throw Error('Unreviewed roster status');
    return { ...row, role: row.role as BrawlerRole, status: row.status as 'released' | 'announced' | 'unavailable', profile: row.profile as BrawlerProfile };
  }),
};
export const GLOBAL_BRAWLERS: readonly BrawlerKnowledge[] = GLOBAL_BRAWLER_CATALOG.brawlers.filter(row => row.status === 'released').map(row => {
  const original = GLOBAL_STARTER_PACK.brawlers.find(brawler => brawler.id === row.id);
  const mechanics = [...(original?.mechanics ?? [])];
  const add = (enabled: boolean, id: MechanicId, name: string, condition: string) => {
    if (enabled && !mechanics.some(item => item.id === id)) mechanics.push({ id, name, condition, evidence: evidence(`ID ${row.id} 的基础字段归纳：${name}；生成 ${snapshot.generatedAt}。仅主攻击和基础超级技能，不推断装备/替代形态或伤害。`) });
  };
  const p = row.profile;
  add(p.indirect, 'indirect', '间接投射', '投射能越过墙体，但落点、弹速和近身安全仍需判断');
  add(p.ricochet, 'ricochet', '弹射投射物', '保留可利用墙面，并瞄准弹射角度');
  add(p.piercing, 'piercing', '穿透目标', '需要多个目标处于同一攻击路线');
  add(p.wallPass, 'wall-pass', '越墙攻击', '基础攻击字段允许穿越环境；仍受距离与站位限制');
  add(p.summon, 'summon', '召唤能力', '基础技能准备好，召唤物能够存活并发挥作用');
  add(p.mobility, 'mobility', '技能位移', '技能准备好且落点安全；不能默认所有位移都能越过墙');
  add(p.waterWalk, 'water-walk', '水面移动', '利用水路接应，仍要避免脱离队友支援');
  add(p.burstLine, 'line-fire', '连续投射物', '需要瞄准并连续命中，不能按投射物数量直接推断秒伤');
  return { id: row.id, name: row.name, role: row.role, profile: p, mechanics,
    evidence: evidence(`ID ${row.id} 名称、分类与来源标记核对，另排除上线状态待核验的新英雄。射程为源CastingRange相对分档，不是实测格数；距离伤害仅登记增减方向；多形态、装备、Buffies、伤害和当前Meta尚未完整建模。`) };
});

// Announced heroes require an explicit official source and a separate regional release check.
export const ANNOUNCED_BRAWLERS = GLOBAL_BRAWLER_CATALOG.brawlers.filter(row => row.status === 'announced').map(row => ({
  id: row.id, name: row.name, chineseName: row.chineseName, region: 'global' as const,
  announcedAt: row.releaseReview!.announcedAt, url: row.releaseReview!.url,
  note: '官方已公布；正式开放与抢先体验状态待核验，暂不进入普通阵容推荐。毛毛虫可接触或以主攻击收集，完整能力按正式版本继续核验。',
}));
