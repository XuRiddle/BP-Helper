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
