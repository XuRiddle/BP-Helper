import type { KnowledgeSource, ModeId } from './knowledge.js';
import { GLOBAL_MAP_CATALOG } from './map-library.js';

export const TEAM_RESEARCH_SOURCE: KnowledgeSource = {
  id: 'ninja-team-reference', title: 'Brawl Time Ninja · 地图阵容事实核查',
  url: 'https://brawltime.ninja/', publisher: 'Brawl Time Ninja', checkedAt: '2026-10-11',
  rightsStatus: 'limited-factual-reference', allowedUses: ['original-facts'],
  rightsNote: '保留9个地图页各一个三人名单事实和原链接。本轮查得8页标题与名单；火圈页面未成功刷新，显式保留旧记录。记录可能来自缓存，标题月份不能证明当前补丁。未复制排名表、攻略或数值统计，未取得整库转载或AI用途许可；这些例子不成为评分或实测效果证据。',
};
export interface MapTeamResearch {
  region: 'global';
  modeId: ModeId;
  mapName: string;
  url: string;
  observedTeam: readonly [string, string, string];
  checkedAt: string;
  mapBinding: 'name-only';
  metric: 'wins-recorded';
  teamBattles: null;
  window: null;
  displayedMonth: string | null;
  refreshStatus: 'page-read' | 'not-refreshed';
}
const reference = (modeId: ModeId, mapName: string, slug: string, observedTeam: MapTeamResearch['observedTeam'], displayedMonth: string | null, refreshStatus: MapTeamResearch['refreshStatus'] = 'page-read'): MapTeamResearch => ({
  region: 'global', modeId, mapName, observedTeam,
  url: `https://brawltime.ninja/tier-list/mode/${modeId}/map/${slug}`,
  checkedAt: '2026-10-11', mapBinding: 'name-only', metric: 'wins-recorded', teamBattles: null, window: null,
  displayedMonth, refreshStatus,
});
export const MAP_TEAM_RESEARCH: readonly MapTeamResearch[] = [
  reference('gem-grab', 'Hard Rock Mine', 'Hard-Rock-Mine', ['Edgar', 'Rico', 'Wendy'], '2026-09'),
  reference('gem-grab', 'Crystal Arcade', 'Crystal-Arcade', ['Amber', 'Gus', 'Shade'], '2026-10'),
  reference('brawl-ball', 'Sneaky Fields', 'Sneaky-Fields', ['Bibi', 'Rico', 'Surge'], '2026-08'),
  reference('brawl-ball', 'Super Beach', 'Super-Beach', ['Bibi', 'Edgar', 'Griff'], '2026-04'),
  reference('heist', 'Safe Zone', 'Safe-Zone', ['Brock', 'Colt', 'Edgar'], '2026-08'),
  reference('heist', 'Hot Potato', 'Hot-Potato', ['Edgar', 'Griff', 'Rico'], '2026-09'),
  reference('bounty', 'Shooting Star', 'Shooting-Star', ['Brock', 'Piper', 'Wendy'], '2026-09'),
  reference('hot-zone', 'Ring Of Fire', 'Ring-of-Fire', ['Bo', 'Emz', 'Tick'], null, 'not-refreshed'),
  reference('knockout', 'Goldarm Gulch', 'Goldarm-Gulch', ['Bolt', 'Nori', 'Wendy'], '2026-09'),
];

export const TEAM_RESEARCH_LIMITS = '原站三人榜按累计胜场展示，未提供每套阵容的总场次、统计时间窗或明确布局ID；英雄调整胜率不能替代三人胜率。部分榜单还出现重复英雄，不能确认所有样本均属于普通无修改器3v3；本项目剔除重复名单。访客样本存在选择偏差，网页核查日期和标题月份都不能证明当前补丁。本项目不据此标注高胜率或自动改变评分。';

export function mapTeamResearch(mapId: string): MapTeamResearch | undefined {
  const map = GLOBAL_MAP_CATALOG.maps.find(item => item.id === mapId);
  if (!map) return undefined;
  const sourceModes: Partial<Record<ModeId, string>> = { 'gem-grab': '48000000', heist: '48000002', bounty: '48000003', 'brawl-ball': '48000005', 'hot-zone': '48000017', knockout: '48000020' };
  // Name matching is for a reference link only, never for joining layout-specific statistics.
  return MAP_TEAM_RESEARCH.find(item => item.mapName.toLowerCase() === map.name.toLowerCase()
    && sourceModes[item.modeId] === map.modeId);
}
