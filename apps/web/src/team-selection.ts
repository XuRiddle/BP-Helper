import { lineupSize, type KnowledgePack, type MapKnowledge } from '@bp-helper/domain';
import type { Preferences } from './preferences';

export function setAvailable(current: Preferences, pack: KnowledgePack, id: string, available: boolean): Preferences {
  if (!pack.brawlers.some(brawler => brawler.id === id)) return current;
  return { ...current,
    pool: available ? current.pool.some(entry => entry.brawlerId === id) ? current.pool : [...current.pool, { brawlerId: id, comfort: 'learning' }]
      : current.pool.filter(entry => entry.brawlerId !== id),
    lockedIds: available ? current.lockedIds : current.lockedIds.filter(lockedId => lockedId !== id),
  };
}
export function setLocked(current: Preferences, pack: KnowledgePack, id: string, locked: boolean): Preferences {
  if (!locked) return { ...current, lockedIds: current.lockedIds.filter(lockedId => lockedId !== id) };
  if (current.lockedIds.includes(id) || current.lockedIds.length >= lineupSize(current.modeId) || !pack.brawlers.some(brawler => brawler.id === id)) return current;
  // One action reserves a teammate and makes the corresponding hero available.
  const available = setAvailable(current, pack, id, true);
  return { ...available, lockedIds: [...available.lockedIds, id] };
}
export function restorePool(current: Preferences, pack: KnowledgePack): Preferences {
  return { ...current, pool: pack.brawlers.map(brawler => current.pool.find(entry => entry.brawlerId === brawler.id) ?? { brawlerId: brawler.id, comfort: 'learning' }) };
}
export function selectLineupMap(current: Preferences, map: MapKnowledge): Preferences {
  return { ...current, modeId: map.modeId, mapId: map.id, terrain: { ...map.terrain }, terrainConfirmed: false,
    terrainOverride: false, lockedIds: current.lockedIds.slice(0, lineupSize(map.modeId)) };
}
export function moveDuelHero(current: Preferences, id: string, direction: -1 | 1): Preferences {
  const index = current.lockedIds.indexOf(id), target = index + direction;
  if (current.modeId !== 'duels' || index < 0 || target < 0 || target >= current.lockedIds.length) return current;
  const lockedIds = [...current.lockedIds];
  [lockedIds[index], lockedIds[target]] = [lockedIds[target]!, lockedIds[index]!];
  return { ...current, lockedIds };
}
