// End-to-end check against a running server (default: wrangler dev on :8787).
// Walks the OAuth flow the way claude.ai does (discovery, dynamic registration, PKCE, password page,
// token, refresh) and then exercises every MCP tool over Streamable HTTP.
//
//   BASE_URL=http://localhost:8787 OWNER_PASSWORD=... node scripts/e2e.mjs
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';

const BASE = process.env.BASE_URL ?? 'http://localhost:8787';
const PASSWORD = process.env.OWNER_PASSWORD ?? 'local-dev-password-123';
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const b64url = (buf) => buf.toString('base64url');
const step = (name) => console.log(`✓ ${name}`);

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
step('authorize page shows client and redirect host');

const submit = (password) =>
  fetch(`${BASE}/authorize`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies },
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
const { tools } = await rpc('tools/list', {});
const names = tools.map((t) => t.name).sort();
assert.deepEqual(names, ['add_word', 'delete_word', 'get_practice_words', 'get_stats', 'review_word', 'search_words', 'update_word']);
step(`initialize + tools/list (${names.length} tools, instructions included)`);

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
assert.ok(queue.new_words.some((w) => w.id === id));
step('get_practice_words lists it as new');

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

console.log('\nAll checks passed.');
