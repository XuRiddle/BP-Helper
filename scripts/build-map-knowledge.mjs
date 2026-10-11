import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Offline, bounded extraction. Original inputs stay in the ignored research folder.
const folder = resolve(process.argv[2] ?? '.local/research/map-knowledge-20261011');
const output = new URL('../packages/domain/src/data/', import.meta.url);
const checkedAt = process.argv.includes('--maps-only') ? '2026-10-12' : '2026-10-11';
const sha = value => createHash('sha256').update(value).digest('hex');
const names = ['maps', 'tiles', 'locations', 'characters', 'skills', 'projectiles_logic'];
const inputs = {}, provenance = [];
for (const name of names) {
  const bytes = await readFile(resolve(folder, `${name}-raw.json`));
  inputs[name] = JSON.parse(bytes);
  provenance.push({ name, url: `https://api.brawlapi.com/v2/raw/csv_logic/${name}`, sha256: sha(bytes), generatedAt: inputs[name].metadata.generatedAt });
}
const generations = new Set(provenance.map(item => item.generatedAt));
if (generations.size !== 1 || ![...generations][0]) throw Error('Raw game snapshots must share a generation');
const generatedAt = [...generations][0];
const catalog = JSON.parse(await readFile(new URL('global-map-catalog.json', output), 'utf8'));
const modeIds = { '48000000': 'gem-grab', '48000002': 'heist', '48000003': 'bounty', '48000005': 'brawl-ball', '48000017': 'hot-zone', '48000020': 'knockout',
  '48000045': 'brawl-hockey', '48000025': 'wipeout', '48000032': 'brawl-ball-5v5', '48000035': 'knockout-5v5', '48000024': 'duels' };
const rawModes = { 'gem-grab': 'GemGrab', heist: 'Heist', bounty: 'Bounty', 'brawl-ball': 'BrawlBall', 'hot-zone': 'KingOfHill', knockout: 'Knockout',
  'brawl-hockey': 'AirHockey', wipeout: 'Deathmatch', 'brawl-ball-5v5': 'BrawlBall5v5', 'knockout-5v5': 'Knockout5v5', duels: 'TagTeam' };
const locations = new Map(Object.values(inputs.locations.data).map(row => [String(row.id), row]));
const tiles = new Map();
for (const tile of Object.values(inputs.tiles.data)) {
  // '.' has many spawn/entity aliases. '-' represents dynamic tiles, not one static type.
  if (tile.TileCode && tile.TileCode !== '-' && tile.TileCode !== '.') {
    if (tiles.has(tile.TileCode)) throw Error(`Ambiguous static tile ${tile.TileCode}`);
    tiles.set(tile.TileCode, tile);
  }
}
tiles.set('.', inputs.tiles.data.Open);
const entities = new Set(['1', '2', '6', '7', '8']);
const round = (n, total) => Math.round(n / Math.max(1, total) * 100);
const mapped = catalog.maps.filter(map => map.availability === 'source-enabled' && modeIds[map.modeId]);
if (mapped.length !== 194) throw Error('Review the explicit 194-map boundary before expanding it');
const maps = mapped.map(map => {
  const location = locations.get(map.id);
  if (location?.Disabled !== false || location.GameModeVariation !== rawModes[modeIds[map.modeId]]) throw Error(`Conflicting map mode/availability: ${map.id}`);
  const raw = inputs.maps.data[location?.Map];
  if (!raw || !Array.isArray(raw.Data)) throw Error(`Missing exact-ID layout: ${map.id}`);
  const grid = raw.Data.map(row => Array.from(row));
  const height = grid.length, width = grid[0].length, total = width * height;
  if (!height || grid.some(row => row.length !== width)) throw Error(`Nonrectangular layout: ${map.id}`);
  const unknown = new Set();
  const flags = grid.map(row => row.map(code => {
    const tile = tiles.get(code);
    if (!tile && !entities.has(code)) unknown.add(code);
    return { bush: tile?.IsForest === true, wall: tile?.BlocksProjectiles === true,
      breakable: tile?.BlocksProjectiles === true && tile.IsDestructible === true,
      permanent: tile?.BlocksProjectiles === true && tile.IsDestructible === false,
      water: code === 'W' || code === 'V',
      // Unknown entities conservatively interrupt geometric paths and sightlines.
      blocked: tile ? tile.BlocksMovement === true : !entities.has(code),
      sightBlocked: tile ? tile.BlocksProjectiles === true : !entities.has(code) };
  }));
  const cells = flags.flat();
  const center = flags.slice(Math.floor(height / 3), Math.ceil(height * 2 / 3)).flat();
  let longestSightline = 0;
  for (let y = 1; y < height - 1; y++) {
    let run = 0;
    for (let x = 1; x < width - 1; x++) { run = flags[y][x].sightBlocked ? 0 : run + 1; longestSightline = Math.max(run, longestSightline); }
  }
  for (let x = 1; x < width - 1; x++) {
    let run = 0;
    for (let y = 1; y < height - 1; y++) { run = flags[y][x].sightBlocked ? 0 : run + 1; longestSightline = Math.max(run, longestSightline); }
  }
  const visited = new Set(), patches = [];
  let walkable = 0, narrow = 0;
  const neighbors = (x, y) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < width && b < height);
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    if (!flags[y][x].blocked) { walkable++; if (neighbors(x, y).filter(([a, b]) => !flags[b][a].blocked).length <= 2) narrow++; }
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const key = y * width + x;
    if (!flags[y][x].bush || visited.has(key)) continue;
    visited.add(key);
    const queue = [[x, y]];
    for (let i = 0; i < queue.length; i++) for (const [a, b] of neighbors(...queue[i])) {
      const next = b * width + a;
      if (flags[b][a].bush && !visited.has(next)) { visited.add(next); queue.push([a, b]); }
    }
    patches.push(queue.length);
  }
  const count = (set, key) => set.filter(cell => cell[key]).length;
  const bushes = count(cells, 'bush');
  const profile = {
    width, height, wallsPercent: round(count(cells, 'wall'), total),
    breakableWallsPercent: round(count(cells, 'breakable'), total), permanentWallsPercent: round(count(cells, 'permanent'), total),
    bushesPercent: round(bushes, total), waterPercent: round(count(cells, 'water'), total), bushClusters: patches.length,
    largestBushPercent: bushes ? round(Math.max(...patches), bushes) : 0,
    centralWallsPercent: round(count(center, 'wall'), center.length), centralBushesPercent: round(count(center, 'bush'), center.length),
    longestSightline, chokePercent: round(narrow, walkable),
    laneOpenness: [0, 1, 2].map(lane => {
      const band = flags.slice(Math.floor(height / 3), Math.ceil(height * 2 / 3)).flatMap(row => row.slice(Math.floor(width * lane / 3), Math.floor(width * (lane + 1) / 3)));
      return round(band.filter(cell => !cell.blocked).length, band.length);
    }),
    zoneCount: modeIds[map.modeId] === 'hot-zone' ? grid.flat().filter(code => code === '8').length : 0,
    unknownCodes: [...unknown].sort(), tags: [], tactics: [], composition: '', rawMapName: location.Map,
    layoutHash: sha(JSON.stringify(raw.Data)), generatedAt,
  };
  const p = profile;
  const mode = modeIds[map.modeId], duel = mode === 'duels', five = mode.endsWith('-5v5');
  const open = p.centralWallsPercent < 12 && p.longestSightline >= 19;
  const bushConnected = p.bushesPercent >= 12 && p.largestBushPercent >= 25;
  p.tags.push(open ? '长射击路线' : '分段掩体', p.centralWallsPercent >= 18 ? '目标区掩体密集' : '中区可争取视野');
  if (p.bushesPercent >= 12) p.tags.push(bushConnected ? '大块连通草区' : '分散草区');
  if (p.waterPercent > 0) p.tags.push('水面绕行');
  if (p.permanentWallsPercent > 0) p.tags.push('有不可破坏墙');
  if (p.chokePercent >= 15) p.tags.push('狭窄路口较多');
  if (p.zoneCount) p.tags.push(`${p.zoneCount}处热区`);
  p.tactics.push(duel ? '这是个人单挑地图，三位英雄依次上场；先确认射线与退路，不能依赖队友即时保护。'
    : five ? '五位英雄分散覆盖推进与回防通道，保持交叉接应，避免全队集中在同一路。'
      : open ? '开局用远程压力争取中区，侧路保持可相互接应的距离。' : '先占住目标附近的掩体，再绕侧面压迫；不要三人挤在一个路口。');
  if (p.bushesPercent >= 12) p.tactics.push(bushConnected ? (duel ? '连续草区可能藏住接近路线；独自推进前先探草并保留撤退空间。' : '连续草区可能藏住接近路线；推进前探草，队友从另一角度接应。') : '草区分散，逐块排查入口，避免越过掩体后孤立。');
  if (p.waterPercent > 0) p.tactics.push('水面阻挡普通行走但不挡普通弹道，绕行路线和射击路线要分别判断；可走水英雄有额外路径。');
  if (p.breakableWallsPercent > 0) p.tactics.push('开墙会改变投掷掩护和弹射角度；推进前约定需要拆除和需要保留的墙。');
  if (p.zoneCount > 1) p.tactics.push('多热区先分配驻守和机动接应，观察敌方人数后轮换，避免全队追到同一区。');
  const front = bushConnected ? '近身边路 / 刺客' : '远程边路';
  const cover = p.centralWallsPercent >= 18 ? '投掷或弹射压力位' : '稳定中路输出';
  p.composition = duel ? '首发压力位 + 不同攻击方式的后备位 + 末位兜底（依次出场，不是三人协作）'
    : five ? (mode === 'brawl-ball-5v5' ? '推进接应 + 两侧压力 + 保护续航 + 回防位（五位分工参考）' : '两侧安全输出 + 中区压力 + 接应保护 + 机动位（五位分工参考）')
      : mode === 'heist' ? `金库输出 + ${cover} + 回防边路` : `${cover} + ${front} + 保护或控区位`;
  if (mode === 'brawl-hockey') p.tactics.push('冰球射出后沿路线滑行；先争取接球和封堵角度，不把球路等同于英雄移动路线。');
  if (mode === 'wipeout') p.tactics.push('以淘汰积分为目标，领先时减少孤立追击；不把赏金模式的星数规则套到本模式。');
  return { id: map.id, terrain: { openness: open ? 2 : p.centralWallsPercent >= 22 ? 0 : 1, walls: p.centralWallsPercent >= 18 ? 2 : p.centralWallsPercent >= 8 ? 1 : 0, bushes: p.bushesPercent >= 20 ? 2 : p.bushesPercent >= 8 ? 1 : 0 }, profile };
});
await writeFile(new URL('global-map-profiles.json', output), JSON.stringify({ region: 'global', checkedAt, generatedAt, algorithm: 'grid-features-v1', provenance: provenance.slice(0, 3), maps }, null, 2) + '\n');

if (process.argv.includes('--maps-only')) {
  console.log(`Published ${maps.length} layout profiles from generation ${generatedAt}; hero catalogue unchanged.`);
  process.exit(0);
}
const rosterBytes = await readFile(resolve(folder, 'brawlers.json'));
const roster = JSON.parse(rosterBytes).list;
const chinese = JSON.parse(await readFile(resolve(folder, 'zh-names.json'), 'utf8'));
const characters = new Map(Object.values(inputs.characters.data).map(row => [String(row.id), row]));
const roles = { 1: 'damage', 2: 'tank', 3: 'marksman', 4: 'artillery', 5: 'controller', 6: 'assassin', 7: 'support' };
const officialUpdate = 'https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/';
// An enabled/preloaded game character is not proof of a live unlock event.
const releaseReviews = {
  '16000110': { status: 'announced', announcedAt: '2026-09-01', checkedAt, url: officialUpdate,
    note: 'Official announcement verifies Vince and his caterpillar trait. Exact regional live-unlock availability remains unverified; API released/Disabled flags may include preload.' },
};
const reviewedForms = new Set(['16000052', '16000058', '16000084', '16000094']);
const changesCharacter = skill => skill.BehaviorType === 'ChangeCharacter' || (skill.BehaviorType === 'Charge' && [16, 22].includes(skill.ChargeType));
if (roster.length !== 109) throw Error('Review the bounded 109-entry roster before expanding it');
const brawlers = roster.map(brawler => {
  const id = String(brawler.id), character = characters.get(id);
  if (!character || !roles[brawler.class.id]) throw Error(`Unmatched hero/class ${id}`);
  const main = inputs.skills.data[character.WeaponSkill];
  const ultimate = inputs.skills.data[character.UltimateSkill];
  if (!main || !ultimate) throw Error(`Missing primary skills ${id}`);
  const shot = inputs.projectiles_logic.data[main.Projectiles];
  const range = main.CastingRange < 18 ? 'short' : main.CastingRange < 28 ? 'medium' : 'long';
  const distanceDamage = shot?.DamagePercentStart > 0 && shot?.DamagePercentEnd > 0 && shot.DamagePercentStart !== shot.DamagePercentEnd
    ? shot.DamagePercentStart > shot.DamagePercentEnd ? 'falloff' : 'growth' : 'flat-or-unknown';
  const profile = { range, indirect: shot?.Indirect === true, ricochet: shot?.IsBouncing === true,
    piercing: shot?.PiercesCharacters === true,
    wallPass: main.MeleeAttackPiercesEnvironment === true || shot?.PassesEnvironment === true,
    summon: Boolean((main.SummonedCharacters && !changesCharacter(main)) || (ultimate.SummonedCharacters && !changesCharacter(ultimate))),
    mobility: main.BehaviorType === 'Charge' || ultimate.BehaviorType === 'Charge',
    waterWalk: character.CanWalkOverWater === true,
    burstLine: main.NumBulletsInOneAttack > 1 && main.Spread <= 20,
    multiForm: reviewedForms.has(id) || Boolean(main.SecondarySkill || main.SecondarySkill2 || ultimate.SecondarySkill || character.SecondaryWeaponSkill || changesCharacter(main) || changesCharacter(ultimate)), distanceDamage, generatedAt };
  const playable = brawler.released === true && character.Disabled === false && character.Type === 'Hero';
  if (brawler.released && !playable) throw Error(`Conflicting published flags for ${id}`);
  return { id, name: brawler.name, chineseName: chinese[id] ?? (id === '16000088' ? '巴斯光年' : null),
    role: roles[brawler.class.id], upstream: { released: brawler.released, disabled: character.Disabled },
    status: releaseReviews[id]?.status ?? (playable ? 'released' : 'unavailable'), releaseReview: releaseReviews[id] ?? null, profile };
});
if (brawlers.some(brawler => !brawler.chineseName)) throw Error('Missing verified Chinese display name');
await writeFile(new URL('global-brawler-catalog.json', output), JSON.stringify({ region: 'global', checkedAt, generatedAt,
  catalogSource: { url: 'https://api.brawlapi.com/v1/brawlers', sha256: sha(rosterBytes) },
  chineseSource: 'https://brawlify.com/zh-cn/brawlers', provenance: provenance.slice(3),
  rangeDefinition: 'Primary CastingRange bands <18 / 18..27 / >=28 in source units; relative categories, not measured in-game tile ranges.',
  formsReview: { checkedAt, url: officialUpdate, note: 'September 16 fixes explicitly identify Kaze, Moe, Meg and Bonnie as changing forms; those transformations are not treated as independent summoned units.' },
  brawlers }, null, 2) + '\n');
console.log(`Published ${maps.length} layout profiles, ${brawlers.filter(b => b.status === 'released').length} eligible heroes, ${brawlers.filter(b => b.status === 'announced').length} release-unverified announcements and ${brawlers.filter(b => b.status === 'unavailable').length} unavailable entries. Raw generation ${generatedAt}.`);
