// End-to-end check against a running server (default: pnpm dev on :5173).
// Walks the OAuth flow the way claude.ai does (discovery, dynamic registration, PKCE, password page,
// token, refresh) and then exercises every MCP tool over Streamable HTTP.
//
//   BASE_URL=http://localhost:5173 OWNER_PASSWORD=... node scripts/e2e.mjs
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const PASSWORD = process.env.OWNER_PASSWORD ?? 'local-dev-password-123';
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const b64url = (buf) => buf.toString('base64url');
const step = (name) => console.log(`✓ ${name}`);
// Password attempts are rate limited per IP. Locally, each run sends its own fake client IP so reruns
// don't share counters. Against a real Cloudflare domain that header is refused (403), so remote runs
// send none and every attempt counts against your real IP.
const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(BASE).hostname);
const ipHeader = (ip) => (isLocal ? { 'CF-Connecting-IP': ip } : {});
const runIp = `198.51.100.${Math.floor(Math.random() * 254) + 1}`;

// 1. Unauthenticated MCP call → 401 pointing at the protected resource metadata.
let res = await fetch(`${BASE}/mcp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
assert.equal(res.status, 401);
const challenge = res.headers.get('WWW-Authenticate');
const metadataUrl = /resource_metadata="([^"]+)"/.exec(challenge)?.[1];
assert.ok(metadataUrl, `challenge names metadata: ${challenge}`);
step('401 with resource_metadata challenge');

// 2. Discovery.
const resource = await (await fetch(metadataUrl)).json();
assert.equal(resource.resource, `${BASE}/mcp`);
const issuer = resource.authorization_servers[0];
const as = await (await fetch(`${issuer}/.well-known/oauth-authorization-server`)).json();
assert.ok(as.registration_endpoint && as.authorization_endpoint && as.token_endpoint);
step('protected resource + authorization server metadata');

// 3. Dynamic client registration, as a public client.
res = await fetch(as.registration_endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    client_name: 'E2E Claude',
    redirect_uris: [REDIRECT],
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'none',
  }),
});
assert.equal(res.status, 201, await res.clone().text());
const client = await res.json();
step(`registered client ${client.client_id.slice(0, 8)}…`);

// 4. Authorization page.
const verifier = b64url(randomBytes(32));
const authUrl = new URL(as.authorization_endpoint);
Object.entries({
  response_type: 'code',
  client_id: client.client_id,
  redirect_uri: REDIRECT,
  code_challenge: b64url(createHash('sha256').update(verifier).digest()),
  code_challenge_method: 'S256',
  state: 'xyz',
  resource: resource.resource,
}).forEach(([k, v]) => authUrl.searchParams.set(k, v));
res = await fetch(authUrl);
assert.equal(res.status, 200);
const cookies = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const html = await res.text();
const handle = /name="handle" value="([^"]+)"/.exec(html)?.[1];
assert.ok(handle && html.includes('E2E Claude') && html.includes('claude.ai'));
// Task 4.7: the page speaks the browser's language (Spanish when it sends none).
assert.match(html, /<html lang="es">/);
assert.match(html, /¿Conectar E2E Claude\?/);
const english = await (await fetch(authUrl, { headers: { 'Accept-Language': 'en-GB,en;q=0.9' } })).text();
assert.match(english, /<html lang="en">/);
assert.match(english, /Connect E2E Claude\?/);
// Task 5.2: the page Claude opens links the privacy policy and terms, in its language.
assert.match(html, /href="\/privacidad"/);
assert.match(english, /href="\/en\/terms"/);
step('authorize page shows client and redirect host, in Spanish or English');

// Sign-in options, and the Google flow up to the point where a real Google account would be needed.
const authOptions = await (await fetch(`${BASE}/api/auth`)).json();
if (authOptions.google) {
  assert.ok(html.includes('Continuar con Google'), 'authorize page offers Google');
  const start = await fetch(`${BASE}/auth/google/start?return=%2F`, { redirect: 'manual' });
  assert.equal(start.status, 302);
  const google = new URL(start.headers.get('Location'));
  assert.equal(google.origin + google.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(google.searchParams.get('redirect_uri'), `${BASE}/auth/google/callback`);
  assert.ok(google.searchParams.get('client_id')?.endsWith('.apps.googleusercontent.com'));
  assert.equal(google.searchParams.get('code_challenge_method'), 'S256');
  const flowCookie = start.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const forged = await fetch(`${BASE}/auth/google/callback?state=forged&code=x`, {
    headers: { Cookie: flowCookie },
    redirect: 'manual',
  });
  assert.equal(forged.status, 400);
  step('Google sign-in: start redirects to Google with PKCE; a forged callback is refused');
} else {
  assert.ok(!html.includes('Continuar con Google'));
  step('Google sign-in not configured on this server (no client secret): not offered');
}

const submit = (password) =>
  fetch(`${BASE}/authorize`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies, ...ipHeader(runIp) },
    body: new URLSearchParams({ handle, password, decision: 'approve' }),
  });

res = await submit('wrong-password');
assert.equal(res.status, 401);
step('wrong password refused, form shown again');

res = await submit(PASSWORD);
assert.equal(res.status, 302, await res.clone().text());
const callback = new URL(res.headers.get('Location'));
assert.equal(callback.origin + callback.pathname, REDIRECT);
assert.equal(callback.searchParams.get('state'), 'xyz');
const code = callback.searchParams.get('code');
assert.ok(code);
step('right password redirects to claude.ai with a code');

// 5. Token exchange + refresh.
const token = async (params) => {
  const r = await fetch(as.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: client.client_id, ...params }),
  });
  assert.equal(r.status, 200, await r.clone().text());
  return r.json();
};
let tokens = await token({
  grant_type: 'authorization_code',
  code,
  redirect_uri: REDIRECT,
  code_verifier: verifier,
  resource: resource.resource,
});
assert.ok(tokens.access_token && tokens.refresh_token);
tokens = await token({ grant_type: 'refresh_token', refresh_token: tokens.refresh_token });
assert.ok(tokens.access_token);
step('code exchanged, refresh token works');

// 6. MCP over Streamable HTTP (2025-era JSON-RPC, as most clients still speak).
let nextId = 1;
async function rpc(method, params) {
  const r = await fetch(`${BASE}/mcp`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokens.access_token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'MCP-Protocol-Version': '2025-06-18',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
  });
  const body = await r.text();
  assert.equal(r.status, 200, body);
  const json = r.headers.get('Content-Type')?.includes('text/event-stream')
    ? JSON.parse(body.split('\n').filter((l) => l.startsWith('data:')).at(-1).slice(5))
    : JSON.parse(body);
  assert.ok(!json.error, JSON.stringify(json.error));
  return json.result;
}
async function call(name, args = {}) {
  const result = await rpc('tools/call', { name, arguments: args });
  const text = result.content[0].text;
  if (result.isError) return { error: text };
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const init = await rpc('initialize', {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'e2e', version: '1' },
});
assert.ok(init.instructions?.includes('get_practice_words'));
// Generated from the owner's settings (task 4.2): either their language or the "not set yet" wording.
const learnerLine = /a (\w+) speaker practising spoken English|native language is not set/.exec(init.instructions);
assert.ok(learnerLine, 'instructions describe the learner');
const { tools } = await rpc('tools/list', {});
const names = tools.map((t) => t.name).sort();
assert.deepEqual(names, ['add_word', 'delete_word', 'get_practice_words', 'get_stats', 'record_lesson', 'review_word', 'search_words', 'update_word']);
const translationField = tools.find((t) => t.name === 'add_word').inputSchema.properties.translation.description;
if (learnerLine[1]) assert.equal(translationField, `${learnerLine[1]} equivalent(s).`);
step(`initialize + tools/list (${names.length} tools; instructions for ${learnerLine[1] ? `a ${learnerLine[1]} speaker` : 'a learner without settings'})`);

// Lecciones: the assistant records a result; more goals than the lesson has is refused.
const lesson = await call('record_lesson', { lesson: 'hotel', goals_met: 1 });
assert.ok(['retry', 'passed'].includes(lesson.status), JSON.stringify(lesson));
assert.equal(lesson.goals, 4);
assert.ok((await call('record_lesson', { lesson: 'hotel', goals_met: 9 })).error);
step('record_lesson: result kept, impossible result refused');

const term = `run out of ${Date.now()}`;
const added = await call('add_word', {
  term,
  meaning: 'to use all of something so none is left',
  translation: 'quedarse sin',
  example: 'We ran out of milk.',
  context: 'Wanted to say "nos quedamos sin gasolina"',
  kind: 'phrasal_verb',
});
assert.equal(added.already_saved, false);
const id = added.word.id;
assert.equal(added.word.status, 'new');
const again = await call('add_word', { term: `  ${term.toUpperCase()} `, meaning: 'dup' });
assert.equal(again.already_saved, true);
assert.equal(again.word.id, id);
step('add_word saves once, duplicates detected');

let queue = await call('get_practice_words', { limit: 5, new_words: 10 });
// New words come oldest first, at most as many as the owner's daily limit has left: the new one is listed
// unless older new words already fill that.
assert.equal(typeof queue.new_words_left_today, 'number');
assert.ok(queue.new_words.length <= Math.min(10, queue.new_words_left_today));
assert.ok(queue.new_words.some((w) => w.id === id) || queue.new_words.length === Math.min(10, queue.new_words_left_today));
step(`get_practice_words: new words within the daily limit (${queue.new_words_left_today} left today)`);

let review = await call('review_word', { id, rating: 1, mode: 'production', note: 'said "run off of"' });
assert.match(review.next_review, /minute/);
review = await call('review_word', { id, rating: 3 });
assert.ok(review.word.times_reviewed === 2);
step(`review_word: again → minutes, good → ${review.next_review}`);

const found = await call('search_words', { query: 'quedarse' });
assert.ok(found.some((w) => w.id === id));
const updated = await call('update_word', { id, notes: 'Stress on OUT', suspended: true });
assert.equal(updated.notes, 'Stress on OUT');
assert.equal(updated.status, 'suspended');
queue = await call('get_practice_words', { limit: 30, new_words: 10 });
assert.ok(![...queue.reviews, ...queue.new_words].some((w) => w.id === id));
step('search_words finds it; update_word edits and suspends it');

const stats = await call('get_stats');
assert.ok(stats.words.total >= 1 && stats.hardest_words.length >= 1);
step('get_stats');

assert.equal(await call('delete_word', { id }), `Deleted "${term}".`);
assert.match((await call('delete_word', { id })).error, /No word/);
assert.match((await call('review_word', { id, rating: 3 })).error, /No word/);
step('delete_word removes it; missing ids reported as errors');

// 7. Settings (task 4.1), through the dashboard API with a password session. Remotely nothing is changed:
// only refused requests are sent there.
{
  const login = await fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, ...ipHeader(runIp) },
    body: JSON.stringify({ password: PASSWORD }),
  });
  assert.ok(login.ok, `dashboard login: ${login.status}`);
  const session = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const me = await (await fetch(`${BASE}/api/me`, { headers: { Cookie: session } })).json();
  assert.equal(typeof me.needsSetup, 'boolean');
  assert.equal(me.settings.targetLanguage, 'en');
  // This run connected the owner through /authorize above with a client named "E2E Claude": the dashboard
  // names it Claude (tasks 4.4 and 4.8).
  const claude = me.assistants.find((a) => a.name === 'Claude');
  assert.ok(claude, JSON.stringify(me.assistants));
  assert.equal(typeof claude.since, 'number');
  const put = (body, origin = BASE) =>
    fetch(`${BASE}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: session },
      body: JSON.stringify(body),
    });
  assert.equal((await put({ nativeLanguage: 'es', level: 'expert', newPerDay: 5 })).status, 400);
  assert.equal((await put({ nativeLanguage: 'es', level: 'beginner', newPerDay: 5 }, 'https://evil.example')).status, 403);
  if (isLocal) {
    const saved = await (await put({ nativeLanguage: 'es', level: 'intermediate', newPerDay: 7 })).json();
    assert.equal(saved.newPerDay, 7);
    const after = await (await fetch(`${BASE}/api/me`, { headers: { Cookie: session } })).json();
    assert.equal(after.needsSetup, false);
    assert.equal(after.settings.level, 'intermediate');
  }
  step(`settings: /api/me answers; bad values and other sites refused${isLocal ? '; saving works' : ''}`);

  // Words from the dashboard (tasks 4.5 and 4.6): a CSV of the deck, and edits only on the user's own words
  // from this site. Nothing is changed: the id below does not exist.
  const csv = await fetch(`${BASE}/api/words.csv?sep=semicolon&tz=UTC`, { headers: { Cookie: session } });
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('Content-Type') ?? '', /^text\/csv/);
  assert.deepEqual([...new Uint8Array(await csv.arrayBuffer()).slice(0, 3)], [0xef, 0xbb, 0xbf]);
  const edit = (method, origin = BASE) =>
    fetch(`${BASE}/api/words/999999999999`, {
      method,
      headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: session },
      body: method === 'PATCH' ? JSON.stringify({ notes: 'x' }) : undefined,
    });
  assert.equal((await edit('PATCH')).status, 404);
  assert.equal((await edit('DELETE')).status, 404);
  assert.equal((await edit('DELETE', 'https://evil.example')).status, 403);
  step('words: CSV export with BOM; edits and deletes only on own words, only from this site');

  // Task 5.1: everything about the user as JSON. Deleting the account is covered by tests/account.test.ts:
  // here it would delete the local owner's deck, so only the refusals are checked.
  const data = await fetch(`${BASE}/api/account.json`, { headers: { Cookie: session } });
  assert.equal(data.status, 200);
  assert.match(data.headers.get('Content-Disposition') ?? '', /^attachment; filename="lacuna-datos-/);
  const exported = await data.json();
  assert.ok(exported.account?.id && Array.isArray(exported.words) && Array.isArray(exported.reviews));
  const deleteAccount = (body, origin) =>
    fetch(`${BASE}/api/account`, {
      method: 'DELETE',
      headers: { Cookie: session, 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
      body: JSON.stringify(body),
    });
  assert.equal((await deleteAccount({})).status, 400);
  assert.equal((await deleteAccount({ confirm: 'delete my account' }, 'https://evil.example')).status, 403);
  assert.equal((await fetch(`${BASE}/api/account.json`)).status, 401);
  step('account: data download as JSON; deleting needs the confirmation and this site');

  // Task 5.4: the usage panel, for the administrator (the owner signs in with the password here).
  const usage = await fetch(`${BASE}/api/admin/usage?offset=-180`, { headers: { Cookie: session } });
  assert.equal(usage.status, 200);
  const report = await usage.json();
  assert.ok(report.totals.users >= 1 && report.days.length === 30);
  assert.equal((await (await fetch(`${BASE}/api/me`, { headers: { Cookie: session } })).json()).admin, true);
  assert.equal((await fetch(`${BASE}/api/admin/usage`)).status, 401);
  step('usage panel: counts for the administrator only');

  // Pages (task 4.3): the landing for visitors, the dashboard at /app/, a real 404, and the home page
  // sending someone signed in straight to their dashboard.
  const page = (path, headers = {}) => fetch(`${BASE}${path}`, { headers, redirect: 'manual' });
  const landing = await page('/');
  assert.equal(landing.status, 200);
  assert.match(await landing.text(), /Crear cuenta gratis/);
  const app = await page('/app/');
  assert.equal(app.status, 200);
  assert.match(await app.text(), /<div id="root">/);
  assert.equal((await page('/no-such-page')).status, 404);
  // Each section of the dashboard has its own address, all served by the same page; others under /app/ are 404.
  for (const section of ['/app/lecciones', '/app/lecciones/quejarte-en-un-hotel', '/app/palabras', '/app/progreso/', '/app/conectar', '/app/ajustes', '/app/uso']) {
    const res = await page(section);
    assert.equal(res.status, 200, section);
    assert.match(await res.text(), /<div id="root">/, section);
  }
  assert.equal((await page('/app/no-such-section')).status, 404);
  assert.equal((await page('/app/lecciones/no-such-lesson')).status, 404);
  const home = await page('/', { Cookie: session });
  assert.equal(home.status, 302);
  assert.equal(home.headers.get('Location'), '/app/');
  // Task 4.7: the landing in each language. A browser in another language goes to /en/; a choice made with
  // the language link is kept in a cookie and wins; search engines (no language) stay where they are.
  const toEnglish = await page('/', { 'Accept-Language': 'en-US,en;q=0.9' });
  assert.equal(toEnglish.status, 302);
  assert.equal(toEnglish.headers.get('Location'), '/en/');
  assert.equal((await page('/', { 'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8' })).status, 200);
  const englishLanding = await page('/en/');
  assert.equal(englishLanding.status, 200);
  const englishHtml = await englishLanding.text();
  assert.match(englishHtml, /<html lang="en">/);
  assert.match(englishHtml, /Create a free account/);
  assert.match(englishHtml, /hreflang="es" href="https:\/\/lacuna-app.com\/"/);
  const pick = await page('/?lang=en&utm_source=x');
  assert.equal(pick.status, 302);
  assert.equal(pick.headers.get('Location'), '/en/?utm_source=x');
  assert.match(pick.headers.get('Set-Cookie') ?? '', /^lacuna-lang=en; Path=\/; Max-Age=\d+; SameSite=Lax/);
  assert.equal((await page('/en/', { Cookie: 'lacuna-lang=es' })).headers.get('Location'), '/');
  assert.equal((await page('/', { Cookie: 'lacuna-lang=es', 'Accept-Language': 'en' })).status, 200);
  const missing = await page('/no-such-page', { 'Accept-Language': 'en' });
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found/);
  const englishCsv = await page('/api/words.csv', { Cookie: `${session}; lacuna-lang=en` });
  assert.match((await englishCsv.text()).replace(/^\uFEFF/, ''), /^Term,Kind,Meaning,/);
  assert.match(englishCsv.headers.get('Content-Disposition') ?? '', /lacuna-words-/);
  step('languages: /en/ for other browsers, ?lang= remembered in a cookie, English 404 and CSV');

  // Task 5.2: the privacy policy and terms, in each language, linked from both landings.
  // Each language has its own contact address; both reach the same inbox (Cloudflare Email Routing).
  for (const [path, text, contact] of [
    ['/privacidad', /Política de privacidad/, /soporte@lacuna-app\.com/],
    ['/terminos', /Términos de uso/, /soporte@lacuna-app\.com/],
    ['/en/privacy', /Privacy policy/, /support@lacuna-app\.com/],
    ['/en/terms', /Terms of use/, /support@lacuna-app\.com/],
  ]) {
    const res = await page(path);
    assert.equal(res.status, 200, path);
    const body = await res.text();
    assert.match(body, text, path);
    assert.match(body, contact, path);
  }
  assert.equal((await page('/privacidad', { 'Accept-Language': 'en' })).headers.get('Location'), '/en/privacy');
  assert.equal((await page('/en/terms?lang=es')).headers.get('Location'), '/terminos');
  assert.match(await (await page('/', { 'Accept-Language': 'es' })).text(), /href="\/privacidad"/);
  assert.match(englishHtml, /href="\/en\/terms"/);
  step('legal: privacy policy and terms in Spanish and English, linked from the landing');

  // Task 6.6: the public help (the documentation the connector directories ask for), linked from both landings.
  for (const [path, title, address, contact] of [
    ['/ayuda', /<h1>Ayuda<\/h1>/, /https:\/\/lacuna-app\.com\/mcp/, /soporte@lacuna-app\.com/],
    ['/en/help', /<h1>Help<\/h1>/, /https:\/\/lacuna-app\.com\/mcp/, /support@lacuna-app\.com/],
  ]) {
    const res = await page(path);
    assert.equal(res.status, 200, path);
    const body = await res.text();
    for (const pattern of [title, address, contact]) assert.match(body, pattern, path);
  }
  assert.equal((await page('/ayuda', { 'Accept-Language': 'en' })).headers.get('Location'), '/en/help');
  assert.match(await (await page('/', { 'Accept-Language': 'es' })).text(), /href="\/ayuda"/);
  assert.match(englishHtml, /href="\/en\/help"/);
  step('help: how to connect and use Lacuna, in Spanish and English, linked from the landing');

  // Task 4.3: the public repository, linked from both landings' footers.
  assert.match(await (await page('/', { 'Accept-Language': 'es' })).text(), /href="https:\/\/github\.com\/yeikobu\/lacuna"/);
  assert.match(englishHtml, /href="https:\/\/github\.com\/yeikobu\/lacuna"/);

  // Task 6.3: a quiet donations link on both landings.
  assert.match(await (await page('/', { 'Accept-Language': 'es' })).text(), /href="https:\/\/ko-fi\.com\/yeikobu"/);
  assert.match(englishHtml, /href="https:\/\/ko-fi\.com\/yeikobu"/);
  step('donations: Ko-fi linked from both landings');

  // The demo video is served in ranges, which Safari needs to play it.
  const video = await page('/demo/lacuna-demo.mp4', { Range: 'bytes=0-1023' });
  assert.equal(video.status, 206);
  assert.match(video.headers.get('Content-Type') ?? '', /^video\/mp4/);
  step('pages: landing at /, dashboard at /app/ and its sections, 404 for unknown paths, signed-in home → /app/, demo video in ranges');
}

// 8. Password attempts are limited per IP (5 a minute), separately for the dashboard and /authorize,
// and the limit never touches MCP calls. Cloudflare's limiter counts in time windows and is approximate
// by design, so a run that straddles a window boundary is limited a little later than the 6th attempt.
// Locally a second fake IP keeps these attempts apart from the flow above. Remotely this section counts
// against your real IP and locks it out of both password pages for a minute; wait before rerunning.
const testIp = `203.0.113.${Math.floor(Math.random() * 254) + 1}`;
// Locally (and in CI) the limiter is exact, so the counts are asserted. On a real Cloudflare domain it is
// approximate and applies with a delay: a burst can pass before the count catches up, and a rerun within
// a minute starts out limited. There every response must still be a 401 or a 429 with Retry-After, and the
// outcome is reported rather than asserted.
async function attemptsUntilLimited(attempt) {
  for (let i = 1; i <= 12; i++) {
    const r = await attempt();
    if (r.status === 429) {
      assert.equal(r.headers.get('Retry-After'), '60');
      return i;
    }
    assert.equal(r.status, 401, `attempt ${i} should be a plain wrong password`);
  }
  if (isLocal) assert.fail('never rate limited after 12 wrong passwords');
  return null;
}

function reportLimit(what, limitedAt, minimum) {
  if (isLocal) {
    assert.ok(limitedAt >= minimum, `limited too early, at attempt ${limitedAt}`);
    step(`${what}: 429 with Retry-After at attempt ${limitedAt}`);
  } else if (limitedAt === null) {
    step(`${what}: not limited within 12 attempts (Cloudflare's limiter applies with a delay; see README)`);
  } else {
    step(`${what}: 429 with Retry-After at attempt ${limitedAt}`);
  }
}

const loginLimitedAt = await attemptsUntilLimited(() =>
  fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, ...ipHeader(testIp) },
    body: JSON.stringify({ password: 'wrong-password' }),
  }),
);
reportLimit('dashboard login', loginLimitedAt, 6);

if (loginLimitedAt !== null) {
  const limited = await fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, ...ipHeader(testIp) },
    body: JSON.stringify({ password: PASSWORD }),
  });
  if (isLocal) {
    assert.equal(limited.status, 429);
    step('while limited, even the right password is refused');
  } else {
    assert.ok([204, 429].includes(limited.status), `right password while limited: ${limited.status}`);
    step(`right password while limited: ${limited.status === 429 ? 'refused' : "let through (the limiter's count is approximate)"}`);
  }
}

res = await fetch(authUrl, { headers: ipHeader(testIp) });
assert.equal(res.status, 200);
const cookies2 = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const handle2 = /name="handle" value="([^"]+)"/.exec(await res.text())?.[1];
const authorizeLimitedAt = await attemptsUntilLimited(() =>
  fetch(`${BASE}/authorize`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies2, ...ipHeader(testIp) },
    body: new URLSearchParams({ handle: handle2, password: 'wrong-password', decision: 'approve' }),
  }),
);
// Locally attempt 1 here must be a 401 although this IP is limited on the dashboard: separate counters.
reportLimit('authorize page (own counter)', authorizeLimitedAt, 6);

const stillWorks = await rpc('tools/list', {});
assert.ok(stillWorks.tools.length === 8);
step('MCP calls are not rate limited');

// Task 5.3: MCP requests per user and minute (MCP_LIMITER, 120 a minute). Past it, a tool answers with what to
// tell the learner instead of running. Calls go in bursts of 20 so 200 fit well inside the minute. Locally the
// limit must show; on Cloudflare the limiter is approximate and applies with a delay, so there it is reported.
let mcpLimitedAt = 0;
for (let sent = 0; sent < 200 && !mcpLimitedAt; sent += 20) {
  const burst = await Promise.all(
    Array.from({ length: 20 }, () => rpc('tools/call', { name: 'get_stats', arguments: {} })),
  );
  const limited = burst.findIndex((r) => r.isError && /too many requests to Lacuna/.test(r.content[0].text));
  if (limited >= 0) mcpLimitedAt = sent + limited + 1;
}
if (isLocal) assert.ok(mcpLimitedAt > 0, 'MCP requests were never limited');
step(
  mcpLimitedAt
    ? `MCP requests per user limited after about ${mcpLimitedAt} calls in a minute, with a message for Claude`
    : "MCP requests not limited within 200 calls (Cloudflare's limiter applies with a delay; see README)",
);

console.log('\nAll checks passed.');
