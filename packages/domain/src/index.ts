export const REGIONS = ['cn', 'global'] as const;
export type Region = (typeof REGIONS)[number];

// A recommendation must remain traceable to the rules and knowledge used at that time.
export interface VersionContext {
  region: Region;
  patchId: string;
  seasonId: string;
  rulesetId: string;
  knowledgeVersion: string;
  engineVersion: string;
}

export interface SystemStatus {
  service: 'bp-helper-api';
  version: string;
  database: 'ready' | 'unavailable';
  regions: readonly Region[];
}

export * from './knowledge.js';
export * from './modes.js';
export * from './catalog.js';
export * from './recommendation.js';
export * from './map-library.js';
export * from './map-research.js';
export * from './roster.js';
export * from './china-reference.js';
export * from './ranked.js';
export * from './draft-recommendation.js';
