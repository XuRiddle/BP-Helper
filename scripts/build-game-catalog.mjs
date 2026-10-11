import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

// Offline publication step: the reviewed inputs stay in the ignored research directory.
// Only identifiers, names, relationships and source flags enter the static website.
const input = new URL('../.local/research/', import.meta.url);
const output = new URL('../packages/domain/src/data/global-map-catalog.json', import.meta.url);
const files = ['v1-maps.json', 'v1-gamemodes.json', 'v1-events.json', 'zh-maps.html'];
const raw = await Promise.all(files.map(name => readFile(new URL(name, input), 'utf8')));
const [maps, modes, events] = raw.slice(0, 3).map(text => JSON.parse(text));
const html = raw[3];
if (!Array.isArray(maps.list) || !Array.isArray(modes.list) || !Array.isArray(events.active)) throw Error('Invalid source response');
for (const list of [maps.list, modes.list]) {
  if (new Set(list.map(item => item.id)).size !== list.length) throw Error('Duplicate source ID');
}
const decode = text => text.replace(/<[^>]*>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const aliases = new Map([...html.matchAll(/<a\b[^>]*href="[^\"]*\/maps\/([0-9]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(match => [Number(match[1]), decode(match[2])]));
const modeAliases = new Map([...html.matchAll(/<img\b[^>]*src="\/images\/game-modes\/(\d+)\.png"[^>]*alt="([^"]+)"/g)].map(match => [Number(match[1]), decode(match[2])]));
if (aliases.size < 100 || modeAliases.size < 10) throw Error('Chinese directory structure changed; review before publishing');
const sourceModes = new Map(modes.list.map(mode => [mode.id, mode]));
const sourceMaps = new Map(maps.list.map(map => [map.id, map]));
const selected = maps.list.filter(map => map.disabled === false).map(map => ({
  id: String(map.id), modeId: String(map.gameMode.id), name: map.name,
  chineseName: aliases.get(map.id) ?? null, layoutVersion: map.version,
  availability: 'source-enabled',
}));
for (const map of maps.list.filter(map => map.disabled === false)) {
  if (!sourceModes.has(map.gameMode.id)) sourceModes.set(map.gameMode.id, { ...map.gameMode, disabled: null });
}
// The HTML directory has a few extra IDs absent from the API. Retain their uncertainty.
for (const group of html.matchAll(/<div\b[^>]*class="notrot__group(?:\s[^\"]*)?"[^>]*>([\s\S]*?)(?=<div\b[^>]*class="notrot__group(?:\s[^\"]*)?"|$)/g)) {
  const modeId = Number(group[1].match(/\/images\/game-modes\/(\d+)\.png/)?.[1]);
  if (!modeId) continue;
  for (const match of group[1].matchAll(/href="[^\"]*\/maps\/(\d+)"/g)) {
    const id = Number(match[1]);
    if (sourceMaps.has(id) || selected.some(map => map.id === String(id))) continue;
    selected.push({ id: String(id), modeId: String(modeId), name: aliases.get(id), chineseName: aliases.get(id), layoutVersion: null, availability: 'directory-only' });
    if (!sourceModes.has(modeId)) sourceModes.set(modeId, { id: modeId, name: modeAliases.get(modeId), disabled: null });
  }
}
if (selected.some(map => !map.name || !sourceModes.has(Number(map.modeId)))) throw Error('Incomplete map relationship');
const snapshot = {
  region: 'global', checkedAt: '2026-10-11', version: 'global-directory-2026-10-11.1',
  sources: { api: 'https://api.brawlapi.com/v1/maps', modes: 'https://api.brawlapi.com/v1/gamemodes', directory: 'https://brawlify.com/zh-cn/maps', events: 'https://api.brawlapi.com/v1/events' },
  inputHashes: Object.fromEntries(files.map((name, index) => [name, createHash('sha256').update(raw[index]).digest('hex')])),
  sourceModeCount: modes.list.length, sourceMapCount: maps.list.length,
  rotationStatus: events.active.length === 0 && events.upcoming.length === 0 ? 'unavailable' : 'requires-review',
  modes: [...sourceModes.values()].sort((a, b) => a.id - b.id).map(mode => ({ id: String(mode.id), name: mode.name, chineseName: modeAliases.get(mode.id) ?? null, sourceDisabled: mode.disabled })),
  maps: selected.sort((a, b) => Number(a.id) - Number(b.id)),
};
await mkdir(new URL('.', output), { recursive: true });
const json = JSON.stringify(snapshot, null, 2).replace(/\{\n\s+"id": ([\s\S]*?)\n\s+\}/g, match => JSON.stringify(JSON.parse(match)));
await writeFile(output, `${json}\n`);
console.log(`Published ${snapshot.modes.length} mode identities, ${snapshot.maps.filter(map => map.availability === 'source-enabled').length} source-enabled maps and ${snapshot.maps.filter(map => map.availability === 'directory-only').length} unverified directory entries. No tutorials, images or statistics exported.`);
