import type { VersionContext } from './index.js';

export type ModeId = 'gem-grab' | 'brawl-ball' | 'heist' | 'bounty' | 'hot-zone' | 'knockout'
  | 'brawl-hockey' | 'wipeout' | 'brawl-ball-5v5' | 'knockout-5v5' | 'duels';
export type BrawlerRole = 'damage' | 'tank' | 'marksman' | 'artillery' | 'controller' | 'assassin' | 'support';
export type TerrainLevel = 0 | 1 | 2;
export type Comfort = 'learning' | 'comfortable' | 'practiced';
export type MechanicId = 'shotgun' | 'line-fire' | 'ricochet' | 'summon' | 'terrain-break' | 'healing' | 'jump' | 'indirect' | 'piercing' | 'wall-pass' | 'water-walk' | 'mobility';
export type ContentUse = 'original-facts' | 'original-rule' | 'adaptation' | 'ai-input' | 'training' | 'asset';

export interface KnowledgeSource {
  id: string;
  title: string;
  url: string;
  publisher: string;
  checkedAt: string;
  rightsStatus: 'conditional-policy' | 'limited-factual-reference' | 'original' | 'permission-pending';
  allowedUses: readonly ContentUse[];
  rightsNote: string;
}

export interface Evidence {
  sourceIds: readonly string[];
  checkedAt: string;
  review: 'source-checked' | 'assumption-reviewed' | 'pending';
  kind: 'original-facts' | 'original-rule';
  note: string;
}

export interface MapTerrain {
  openness: TerrainLevel;
  walls: TerrainLevel;
  bushes: TerrainLevel;
}

export interface ModeKnowledge {
  id: ModeId;
  name: string;
  englishName: string;
  objective: string;
  evidence: Evidence;
}

export interface MapKnowledge {
  id: string;
  name: string;
  modeId: ModeId;
  terrain: MapTerrain;
  layoutNote: string;
  referenceUrl: string;
  evidence: Evidence;
  terrainReview?: 'reference-reviewed' | 'layout-derived' | 'player-required';
  profile?: MapProfile;
}

export interface MapProfile {
  width: number;
  height: number;
  wallsPercent: number;
  breakableWallsPercent: number;
  permanentWallsPercent: number;
  bushesPercent: number;
  waterPercent: number;
  bushClusters: number;
  largestBushPercent: number;
  centralWallsPercent: number;
  centralBushesPercent: number;
  longestSightline: number;
  chokePercent: number;
  laneOpenness: readonly number[];
  zoneCount: number;
  unknownCodes: readonly string[];
  tags: readonly string[];
  tactics: readonly string[];
  composition: string;
  rawMapName: string;
  layoutHash: string;
  generatedAt: string;
}

export interface BrawlerProfile {
  range: 'short' | 'medium' | 'long';
  indirect: boolean;
  ricochet: boolean;
  piercing: boolean;
  wallPass: boolean;
  summon: boolean;
  mobility: boolean;
  waterWalk: boolean;
  burstLine: boolean;
  multiForm: boolean;
  distanceDamage: 'falloff' | 'growth' | 'flat-or-unknown';
  generatedAt: string;
}

export interface BrawlerKnowledge {
  id: string;
  name: string;
  role: BrawlerRole;
  evidence: Evidence;
  mechanics: readonly { id: MechanicId; name: string; condition: string; evidence: Evidence }[];
  profile?: BrawlerProfile;
}

export interface KnowledgePack {
  context: VersionContext;
  checkedAt: string;
  recheckAfter: string;
  coverageNote: string;
  sources: readonly KnowledgeSource[];
  modes: readonly ModeKnowledge[];
  maps: readonly MapKnowledge[];
  brawlers: readonly BrawlerKnowledge[];
  strategyEvidence: Evidence;
  referenceBasis?: {
    kind: 'previous-global-release';
    originRegion: 'global';
    originKnowledgeVersion: string;
    baselineTitle: string;
    baselineUrl: string;
    latestUrl: string;
    assumedReleaseLag: 1;
    note: string;
  };
}

export const ROLE_NAMES: Readonly<Record<BrawlerRole, string>> = {
  damage: '输出', tank: '坦克', marksman: '射手', artillery: '投掷', controller: '控场', assassin: '刺客', support: '支援',
};

// These are project publication decisions for the stated content scope, not a legal opinion.
export function checkEvidence(evidence: Evidence, sources: readonly KnowledgeSource[]): string | null {
  if (evidence.review !== 'source-checked' && evidence.review !== 'assumption-reviewed') return '条目尚未完成来源核查';
  if (evidence.review === 'assumption-reviewed' && (evidence.kind !== 'original-rule' || !evidence.sourceIds.includes('cn-reference-policy'))) return '参考假设缺少独立的规则与来源说明';
  if (!evidence.checkedAt || !evidence.note.trim() || evidence.sourceIds.length === 0) return '条目缺少追溯记录';
  for (const id of evidence.sourceIds) {
    const source = sources.find(candidate => candidate.id === id);
    if (!source) return `来源未登记：${id}`;
    if (source.rightsStatus === 'permission-pending' || !source.allowedUses.includes(evidence.kind)) {
      return `来源尚不允许此用途：${source.title}`;
    }
  }
  return null;
}

export function canUseSource(source: KnowledgeSource, use: ContentUse): boolean {
  return source.rightsStatus !== 'permission-pending' && source.allowedUses.includes(use);
}
