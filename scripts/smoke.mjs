import assert from 'node:assert/strict';

const web = process.env.BP_WEB_URL ?? 'http://127.0.0.1:5180';
const api = process.env.BP_API_URL ?? 'http://127.0.0.1:3080';
const staticOnly = process.argv.includes('--static');
const fetchChecked = async url => {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, `${url} status`);
  return response;
};
const html = await (await fetchChecked(web)).text();
assert.match(html, /BP Helper/);
assert.match(html, /\/assets\/.+\.js/);
assert.equal(await (await fetchChecked(`${web}/health`)).text(), 'ok');
const missingAsset = await fetch(`${web}/assets/missing.js`);
assert.equal(missingAsset.status, 404, 'missing assets must not return SPA HTML');
if (!staticOnly) {
  assert.equal((await (await fetchChecked(`${api}/health/ready`)).json()).database, 'ready');
  const system = await (await fetchChecked(`${web}/api/v1/system`)).json();
  assert.equal(system.service, 'bp-helper-api');
  assert.equal(system.database, 'ready');
  assert.deepEqual(system.regions, ['cn', 'global']);
}
console.log(`Smoke passed: ${staticOnly ? 'static frontend' : 'frontend, API proxy and database readiness'}`);
