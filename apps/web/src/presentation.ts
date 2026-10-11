import { GLOBAL_MAP_CATALOG, GLOBAL_BRAWLER_CATALOG, type KnowledgePack } from '@bp-helper/domain';

export const UI_LOCALE = 'zh-CN' as const;

export const CHINESE_NAME_REFERENCE = {
  region: 'global', checkedAt: '2026-10-11',
  brawlersUrl: 'https://brawlify.com/zh-cn/brawlers',
  mapsUrl: 'https://brawlify.com/zh-cn/maps',
  note: '核对国际服109条英雄目录与地图目录的中文显示名；107位进入参考池，预告上线待核验与已下线限时英雄单独登记。中文显示不是国服可用状态证明。',
} as const;

const brawlerNames: Readonly<Record<string, string>> = {
  '16000000': '雪莉', '16000001': '柯尔特', '16000002': '公牛', '16000003': '布洛克',
  '16000004': '瑞科', '16000006': '巴利', '16000007': '杰西', '16000008': '妮塔',
  '16000010': '艾尔·普里莫', '16000013': '波克', '16000015': '佩佩', '16000029': '贝亚',
};
const externalNames = [
  { id: '16000061', name: 'Gus', chineseName: '格斯' },
  { id: '16000086', name: 'Shade', chineseName: '谢德' },
  { id: '16000040', name: 'Amber', chineseName: '琥珀' },
  { id: '16000026', name: 'Bibi', chineseName: '比比' },
  { id: '16000043', name: 'Edgar', chineseName: '艾德加' },
  { id: '16000050', name: 'Griff', chineseName: '格里夫' },
  { id: '16000014', name: 'Bo', chineseName: '阿渤' },
  { id: '16000030', name: 'Emz', chineseName: '艾魅' },
  { id: '16000022', name: 'Tick', chineseName: '迪克' },
] as const;

// These names identify a cited example only; they do not create scoring-pool entries.
export function externalReferenceName(name: string): string {
  return GLOBAL_BRAWLER_CATALOG.brawlers.find(brawler => brawler.name === name)?.chineseName ?? externalNames.find(brawler => brawler.name === name)?.chineseName ?? name;
}
export function externalReferenceId(name: string): string | undefined {
  return GLOBAL_BRAWLER_CATALOG.brawlers.find(brawler => brawler.name === name)?.id ?? externalNames.find(brawler => brawler.name === name)?.id;
}
const mapNames: Readonly<Record<string, string>> = {
  '15000007': '硬石矿井', '15000008': '水晶街机厅', '15000050': '绿荫球场',
  '15000051': '超级海滩', '15000019': '安全区域', '15000053': '烫手山芋',
};

// The overlay changes display names only. Region, evidence and scoring inputs stay intact.
export function chinesePresentation(pack: KnowledgePack): KnowledgePack {
  if (pack.context.region !== CHINESE_NAME_REFERENCE.region && pack.referenceBasis?.originRegion !== 'global') return pack;
  return {
    ...pack,
    brawlers: pack.brawlers.map(brawler => ({ ...brawler, name: GLOBAL_BRAWLER_CATALOG.brawlers.find(row => row.id === brawler.id)?.chineseName ?? brawlerNames[brawler.id] ?? brawler.name })),
    maps: pack.maps.map(map => ({ ...map, name: mapNames[map.id] ?? GLOBAL_MAP_CATALOG.maps.find(item => item.id === map.id)?.chineseName ?? map.name })),
  };
}
