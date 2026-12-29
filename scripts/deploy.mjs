// Builds and deploys without a moment in which someone sees a broken page:
//
//   pnpm run deploy            production
//   pnpm run deploy:staging    staging, then rebuilds so local wrangler commands target production again
//   … --dry-run                everything but the deployment
//
// Built files have their content's hash in their name. While a deployment spreads, for a minute or so, Cloudflare
// answers each request from the old version or the new one at random, so a page and its files can come from
// different ones. Hence two deployments, when there are new files:
//
//   1. The new files, with the pages as they were. The files of the last week's deployments go along, for the
//      pages still cached or open; what was in each deployment is in /assets/deploys.json.
//   2. Once those files are everywhere, the new pages. Whichever version answers, it has every file.
//
// It ends when every page is the new one. src/client/recover.js is the safety net, for a place not seen from here.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const KEEP_DAYS = 7;
const MANIFEST = 'deploys.json';
const DAY = 24 * 60 * 60 * 1000;

const args = process.argv.slice(2);
const staging = args.includes('staging');
const dryRun = args.includes('--dry-run');
const unknown = args.filter((a) => a !== 'staging' && a !== '--dry-run');
if (unknown.length) fail(`Unknown option: ${unknown.join(' ')}`);

function fail(message) {
  console.error(`✘ ${message}`);
  process.exit(1);
}

function run(command, commandArgs, env = {}) {
  const { status } = spawnSync('pnpm', ['exec', command, ...commandArgs], { stdio: 'inherit', env: { ...process.env, ...env } });
  if (status !== 0) fail(`${command} ${commandArgs.join(' ')} failed.`);
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** A page or file of the site, or null if it is not there or does not answer. */
async function get(url) {
  try {
    const response = await fetch(url, { headers: { 'Accept-Language': 'es' }, signal: AbortSignal.timeout(10_000) });
    return response.ok ? response : null;
  } catch {
    return null;
  }
}

const filesIn = (html) => [...new Set([...html.matchAll(/["(]\/assets\/([\w.-]+)/g)].map((m) => m[1]))].sort();

// 1. Build. CLOUDFLARE_ENV decides which Worker it is for; the build writes that down for wrangler.
const CLOUDFLARE_ENV = staging ? 'staging' : '';
run('vite', ['build'], { CLOUDFLARE_ENV });
const pointer = '.wrangler/deploy/config.json';
const configPath = resolve(dirname(pointer), JSON.parse(readFileSync(pointer, 'utf8')).configPath);
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const target = staging ? 'lacuna-staging' : 'lacuna';
if (config.name !== target) fail(`The build is for ${config.name}, not ${target}.`);
const site = config.vars?.SITE;
if (!site) fail('SITE is missing from vars in wrangler.jsonc.');
const base = `https://${site}`;
const client = resolve(dirname(configPath), config.assets.directory);
const assets = join(client, 'assets');
const built = readdirSync(assets).sort();

/** Every page by its address: app/index.html is /app/, ayuda.html is /ayuda. */
const pages = readdirSync(client, { recursive: true })
  .filter((file) => file.endsWith('.html'))
  .map((file) => {
    const html = readFileSync(join(client, file), 'utf8');
    return { file, path: `/${file.replace(/(index)?\.html$/, '')}`, html, files: filesIn(html) };
  });

// 2. Keep the files of the deployments before this one, and those the live pages ask for, however old.
const live = await Promise.all(pages.map(async ({ path }) => (await get(base + path))?.text()));
const inUse = [...new Set(live.flatMap((html) => filesIn(html ?? '')))];
const manifest = await get(`${base}/assets/${MANIFEST}`);
const earlier = manifest
  ? (await manifest.json()).deploys.filter(({ at }) => Date.now() - Date.parse(at) < KEEP_DAYS * DAY)
  : [];
const before = new Set([...inUse, ...earlier.flatMap(({ files }) => files)]);
let kept = 0;
for (const name of before) {
  if (!/^[\w-][\w.-]*$/.test(name)) fail(`Unexpected file name on ${site}: ${name}`);
  if (existsSync(join(assets, name))) continue;
  let file = null;
  for (let attempt = 0; !file && attempt < 4; attempt++) {
    if (attempt) await sleep(1000);
    file = await get(`${base}/assets/${name}`);
  }
  if (!file) {
    console.warn(`! ${name} is no longer on ${site}: it can't be kept.`);
    continue;
  }
  writeFileSync(join(assets, name), Buffer.from(await file.arrayBuffer()));
  kept++;
}
const now = new Date().toISOString();
// The files in use are dated now: the week they are kept for starts when they are replaced.
const deploys = [{ at: now, files: built }, { at: now, files: inUse }, ...earlier].filter(({ files }) => files.length);
writeFileSync(join(assets, MANIFEST), JSON.stringify({ deploys }, null, 2));
const fresh = built.filter((name) => !before.has(name));
console.log(`\n✓ ${built.length} files built, ${fresh.length} of them new; ${kept} kept from before on ${site}.`);

const deploy = () => run('wrangler', ['deploy', ...(dryRun ? ['--dry-run'] : [])]);

// 3. The new files, with the pages as they were (a page that is new has no earlier self: it goes as it is).
if (fresh.length && inUse.length) {
  pages.forEach(({ file }, i) => live[i] && writeFileSync(join(client, file), live[i]));
  deploy();
  if (!dryRun) {
    // Many requests a round: each one may be answered by either version.
    const requests = fresh.flatMap((name) => Array(10).fill(name));
    await settled('the new files', async () => {
      const found = await Promise.all(requests.map((name) => has(name)));
      return fresh.filter((name) => requests.some((asked, i) => asked === name && !found[i])).map((name) => `${name} not everywhere`);
    });
  }
  for (const { file, html } of pages) writeFileSync(join(client, file), html);
}

// 4. The new pages.
deploy();
if (!dryRun) {
  await settled('the new pages', async () => {
    const checked = pages.filter(({ file }) => !file.endsWith('404.html'));
    return (await Promise.all([...checked, ...checked].map(check))).filter(Boolean);
  });
}
if (staging) run('vite', ['build'], { CLOUDFLARE_ENV: '' });

async function has(name) {
  const answer = await get(`${base}/assets/${name}`);
  await answer?.body?.cancel();
  return answer !== null;
}

/** Waits for six rounds in a row with nothing wrong: `wrong` says what is. */
async function settled(what, wrong) {
  console.log(`\nWaiting for ${what} on ${site}…`);
  const started = Date.now();
  const seconds = () => Math.round((Date.now() - started) / 1000);
  let said = '';
  for (let clean = 0; clean < 6; ) {
    if (seconds() > 240) fail(`Deployed, but ${what} have not settled on ${site} in 4 minutes: check it.`);
    const found = [...new Set(await wrong())].sort();
    clean = found.length ? 0 : clean + 1;
    if (found.length && found.join() !== said) console.log(`  ${String(seconds()).padStart(3)} s  ${found.join(', ')}`);
    if (found.length) said = found.join();
    if (clean < 6) await sleep(2000);
  }
  console.log(`✓ ${what[0].toUpperCase()}${what.slice(1)} are on ${site} (${seconds()} s).`);
}

/** What is wrong with a page as served now, or null. */
async function check({ path, html, files }) {
  const served = await (await get(base + path))?.text();
  if (served === undefined) return `${path} does not answer`;
  const names = filesIn(served);
  const found = await Promise.all(names.map((name) => has(name)));
  const missing = names.filter((_, i) => !found[i]);
  if (missing.length) return `${path} lacks ${missing.join(' and ')}`;
  return names.join() === files.join() && served.length === html.length ? null : `${path} is still the old one`;
}
