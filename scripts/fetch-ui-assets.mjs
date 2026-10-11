import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../apps/web/public/assets/game/', import.meta.url);
const sets = {
  brawlers: ['16000000', '16000001', '16000002', '16000003', '16000004', '16000006', '16000007', '16000008', '16000010', '16000013', '16000015', '16000029', '16000014', '16000022', '16000026', '16000030', '16000040', '16000043', '16000050', '16000061', '16000086'],
  'game-modes': ['48000000', '48000002', '48000003', '48000005', '48000017', '48000020'],
};
const args = process.argv.slice(2);
if (args.some(arg => !['--maps', '--catalog', '--roster'].includes(arg)) || args.length > 1) throw new Error('Usage: node scripts/fetch-ui-assets.mjs [--maps | --catalog | --roster]');
if (args.includes('--roster')) {
  const roster = JSON.parse(await readFile(new URL('../packages/domain/src/data/global-brawler-catalog.json', import.meta.url), 'utf8'));
  sets.brawlers = roster.brawlers.map(b => b.id).sort();
  if (sets.brawlers.length !== 109 || new Set(sets.brawlers).size !== 109 || sets.brawlers.some(id => !/^\d{8}$/.test(id))) throw Error('Review the bounded roster asset set before expanding it');
}
if (args.includes('--maps') || args.includes('--catalog')) {
  const catalog = JSON.parse(await readFile(new URL('../packages/domain/src/data/global-map-catalog.json', import.meta.url), 'utf8'));
  const modes = new Set(sets['game-modes']);
  const wholeCatalog = args.includes('--catalog');
  sets.maps = catalog.maps.filter(map => map.availability === 'source-enabled' && (wholeCatalog || modes.has(map.modeId))).map(map => map.id);
  const expected = wholeCatalog ? 462 : 140;
  if (wholeCatalog) sets['game-modes'] = catalog.modes.filter(mode => mode.sourceDisabled !== null).map(mode => mode.id);
  if (sets.maps.length !== expected || new Set(sets.maps).size !== expected || sets.maps.some(id => !/^\d{8}$/.test(id))
    || (wholeCatalog && (sets['game-modes'].length !== 70 || new Set(sets['game-modes']).size !== 70 || sets['game-modes'].some(id => !/^\d{8}$/.test(id))))) throw new Error('Review the map catalog before changing the bounded asset set');
}
let previous = { assets: [], unavailable: [] };
try { previous = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const assets = [];
const unavailable = [];
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
let downloaded = 0;
async function saveManifest() {
  const published = [...previous.assets.filter(asset => !assets.some(current => current.kind === asset.kind && current.id === asset.id)), ...assets];
  const missing = [...(previous.unavailable ?? []).filter(item => !assets.some(asset => asset.kind === item.kind && asset.id === item.id) && !unavailable.some(current => current.kind === item.kind && current.id === item.id)), ...unavailable];
  await writeFile(new URL('manifest.json', root), JSON.stringify({
    cdnUsage: 'https://github.com/Brawlify/CDN#notice', gamePolicy: 'https://supercell.com/en/fan-content-policy/cn/', transformations: 'none',
    assets: published, unavailable: missing,
  }, null, 2) + '\n');
  // The UI needs paths, while the full hashes and source records stay available separately.
  const index = {};
  for (const asset of published) (index[asset.kind] ??= {})[asset.id] = asset.file;
  for (const item of missing) (index[`unavailable-${item.kind}`] ??= {})[item.id] = item.source;
  await writeFile(new URL('index.json', root), JSON.stringify(index, null, 2) + '\n');
}
// Keep a bounded, explicit set. Verify existing files before reusing them.
for (const [kind, ids] of Object.entries(sets)) {
  await mkdir(new URL(`${kind}/`, root), { recursive: true });
  for (const id of ids) {
    const source = `https://cdn.brawlify.com/${kind}/${kind === 'brawlers' ? 'borderless' : 'regular'}/${id}.png`;
    const file = `assets/game/${kind}/${id}.png`;
    const cached = previous.assets.find(asset => asset.kind === kind && asset.id === id && asset.source === source && asset.file === file);
    if (cached) {
      let bytes;
      try { bytes = await readFile(new URL(`${kind}/${id}.png`, root)); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      if (bytes?.subarray(0, 8).equals(pngSignature) && bytes.length === cached.bytes && sha256(bytes) === cached.sha256) {
        assets.push(cached);
        continue;
      }
    }
    const response = await fetch(source, { headers: { Accept: 'image/png' }, signal: AbortSignal.timeout(30_000) });
    if (response.status === 404 && kind === 'brawlers' && args.includes('--roster')) {
      unavailable.push({ id, kind, source, status: 404, checkedAt: new Date().toISOString() });
      console.log(`Avatar unavailable at source: ${id} (404); retaining explicit missing-image state.`);
      await saveManifest();
      continue;
    }
    if (!response.ok) throw new Error(`${source}: HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.subarray(0, 8).equals(pngSignature)) throw new Error(`${source}: expected PNG`);
    await writeFile(new URL(`${kind}/${id}.png`, root), bytes);
    assets.push({ id, kind, source, file, sha256: sha256(bytes), bytes: bytes.length, retrievedAt: new Date().toISOString() });
    downloaded += 1;
    // A later network failure must not discard provenance for completed downloads.
    await saveManifest();
    if (downloaded % 25 === 0) console.log(`Saved ${downloaded} new assets; verified ${assets.length} in this run.`);
  }
}
await saveManifest();
console.log(`Verified ${assets.length} unmodified UI assets (${downloaded} downloaded) and their SHA-256 provenance.`);
