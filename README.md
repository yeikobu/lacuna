# Lacuna

[![CI](https://github.com/yeikobu/lacuna/actions/workflows/ci.yml/badge.svg)](https://github.com/yeikobu/lacuna/actions/workflows/ci.yml)

Fill the gaps in your spoken vocabulary. Lacuna gives everyone their own vocabulary deck with FSRS spaced
repetition, exposed as a remote MCP server so your AI assistant (Claude, ChatGPT or any other that connects
to MCP servers) can collect the words you're missing while you talk, and bring them back in later voice
conversations.

- **Runtime:** one Cloudflare Worker (free plan is enough).
- **Data:** Cloudflare D1 (SQLite): `users`, and their `words` and `reviews`.
- **Scheduling:** [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), FSRS-7, 90% target retention.
- **MCP:** official TypeScript SDK v2, stateless Streamable HTTP at `/mcp`.
- **Accounts:** sign in with Google (OpenID Connect). Each Google account is a Lacuna user with its own deck.
- **Auth for assistants:** OAuth 2.1 (`@cloudflare/workers-oauth-provider`) with dynamic client registration and
  client metadata documents, so it can be added as a **custom connector** in Claude, ChatGPT or any assistant
  that supports remote MCP servers. Connecting asks you to sign in with Google, and the
  connection only ever sees your deck.

## Tools

| Tool | What the assistant uses it for |
| --- | --- |
| `get_practice_words` | At the start of a conversation: words due now + a few new ones |
| `add_word` | Save a word/expression you were missing (deduplicated) |
| `review_word` | Rate how you did (1 forgot · 2 hard · 3 good · 4 easy), production or recognition |
| `search_words` | Look up what's saved |
| `update_word` | Fix an entry or suspend it |
| `delete_word` | Remove an entry (only when you ask) |
| `get_stats` | Progress: totals, reviews, success rate, most-forgotten words |
| `record_lesson` | Record how many goals of a lesson's mission you met; with all of them it is passed |

The server also sends the assistant usage instructions (`src/worker/instructions.ts`), so it knows how to
weave the words into conversation and when to capture new ones.

### Usage limits

Per user, far above what anyone who practises reaches, to stop abuse and keep Lacuna free. They are set in
`wrangler.jsonc` (for production and for `env.staging`), not in code:

| Limit | Default | Where |
| --- | --- | --- |
| New words saved in 24 hours | 200 | `vars.LIMIT_WORDS_PER_DAY` |
| Words in the deck | 20,000 | `vars.LIMIT_WORDS_TOTAL` |
| MCP requests a minute | 120 | `ratelimits` → `MCP_LIMITER` |

A word already saved never counts. Past a limit the tool answers with what Claude should tell the learner, in
their language (`src/worker/limits.ts`), and nothing is saved.

## Pages

- `/` is the landing page in Spanish and `/en/` in English: plain HTML and CSS (`index.html`,
  `en/index.html`, `src/landing/`), readable without JavaScript. A browser whose first language isn't
  Spanish is sent from `/` to `/en/`; the language link on each page remembers the choice in a cookie.
  Someone already signed in who opens either is sent to `/app/`.
- `/app/` is the React dashboard, after signing in with Google, in sections with their own addresses:
  Inicio (`/app/`: the words due today, one press from practising them with your assistant, and the lesson to go on with), Lecciones
  (`/app/lecciones`: the roadmap from A1 to B2 and how each lesson is going; a lesson is a situation to prepare and
  then practise with your assistant, at its own address and open without an account), Palabras
  (`/app/palabras`: those due first, search, filter, edit, pause, delete), Progreso (`/app/progreso`: activity calendar, stages,
  reviews per day, upcoming reviews, the words you forget most), Conectar asistente (`/app/conectar`) and
  Ajustes (`/app/ajustes`: the interface language, the CSV, all your data as JSON, and deleting the
  account). The same addresses serve both languages. Day buckets use the browser's timezone.
- Deleting an account (`DELETE /api/account`) revokes its assistant connections first, then removes its
  reviews, words and user row in one batch; `GET /api/account.json` is the full data download.
- `/privacidad` and `/terminos` (`/en/privacy`, `/en/terms`): the privacy policy and terms of use, plain
  HTML like the landing, linked from the landing, the dashboard and `/authorize`.
- `/ayuda` (`/en/help`): how to connect Lacuna to an assistant, how to practise, what each tool does, the
  limits and how to disconnect. It is the public documentation for connector directories, linked from the
  footers.
- `/authorize`, the page an assistant opens to connect, and the CSV export follow the same language.
- Any other unknown path gets `404.html`, or `en/404.html` in English.

The demo video on the landing (`public/demo/`) is a [HyperFrames](https://hyperframes.heygen.com) project in
`video/`: `python3 video/prepare-clips.py <recording.mov>` cuts the clips out of the raw screen recording (not
in git), and `pnpm dlx hyperframes@0.10.10 render video` renders it.

## Project layout

| Path | Contents |
| --- | --- |
| `src/worker` | The Cloudflare Worker: OAuth, MCP server and tools, JSON API (`/api/*`), FSRS scheduling. All SQL on words and reviews lives in `deck.ts`, scoped to one user |
| `src/client` | The React app (Vite), served as static assets by the same Worker |
| `src/shared` | Types shared by both: the `/api` contracts |
| `src/shared/lessons.ts` | The roadmap of lessons and which are written; their content is in `src/client/lessons`, how each user is doing in `src/worker/lessons.ts` |
| `migrations` | D1 schema: `0001` words and reviews, `0002` users (every word and review belongs to one), `0005` how each user's lessons are going, `0006` each time they practised one |
| `tests` | Vitest: isolation between users |
| `scripts/e2e.mjs` | End-to-end check of the OAuth flow and every MCP tool |
| `scripts/deploy.mjs` | Builds and deploys, to production or staging, without breaking pages already cached |

Every request reaches the Worker first (`run_worker_first` in `wrangler.jsonc`): it redirects
`www.lacuna-app.com` to `lacuna-app.com`, handles `/mcp`, `/api/*` and the OAuth routes (`/authorize`, `/token`,
`/register`, `/.well-known/*`), and hands every other path to the React app (`ASSETS`).

## Deploy

You need a Cloudflare account (free) and [pnpm](https://pnpm.io). Every command runs from this folder, after `pnpm install`.

```bash
pnpm wrangler login
```

```bash
pnpm wrangler d1 create vocab
```

```bash
pnpm wrangler kv namespace create OAUTH_KV
```

Copy the two ids those commands print into `wrangler.jsonc` (`database_id` and the KV `id`). Then:

```bash
pnpm db:migrate:remote
```

Sign-in needs a Google OAuth client (Google Cloud Console → Google Auth Platform → Clients → Web
application) with `https://<your domain>/auth/google/callback` as an authorized redirect URI. Put its client
id in `vars.GOOGLE_CLIENT_ID` in `wrangler.jsonc`, then set the secrets:

```bash
pnpm wrangler secret put GOOGLE_CLIENT_SECRET --name lacuna
```

```bash
openssl rand -hex 32 | pnpm wrangler secret put SESSION_SECRET --name lacuna
```

Optionally, `OWNER_EMAIL` (the first Google sign-in with that email takes over the deck from before
accounts existed) and `OWNER_PASSWORD` (a password fallback that signs in that owner; production runs
without it).

```bash
pnpm run deploy
```

This builds the React app and the Worker with Vite, then deploys both (`scripts/deploy.mjs`) in two steps: first
the new files with the pages as they were, then, once those files are everywhere, the new pages. The files of
the last week's deployments go along too, so nobody gets a page without its files. It takes about three minutes.
Add `--dry-run` to rehearse it without publishing. It reads the site from `SITE` in `wrangler.jsonc`: change it
along with `routes`. The official instance is the
`lacuna` Worker on `lacuna-app.com` (`routes` in `wrangler.jsonc`). To run your own, put your domain in
`routes`, or replace `routes` with `"workers_dev": true` to get a `lacuna.<your-subdomain>.workers.dev` URL.

Always pass `--name lacuna` (or `--name lacuna-staging`) to one-off `wrangler` commands such as `secret put`:
after a build, plain `wrangler` commands follow the last build's configuration, which may be staging.

## Staging

`staging.lacuna-app.com` is a separate Worker, `lacuna-staging`, with its own D1 database
(`lacuna-staging`), OAuth KV and rate-limit counters (`env.staging` in `wrangler.jsonc`). Use it to try
changes with Claude, voice mode included, without touching production data. Add it in Claude as its own
connector: `https://staging.lacuna-app.com/mcp`.

```bash
pnpm db:migrate:staging
```

```bash
pnpm run deploy:staging
```

Its password lives in the git-ignored `.staging.vars` (`OWNER_PASSWORD="..."`); set it on the Worker with
`pnpm wrangler secret put OWNER_PASSWORD --name lacuna-staging`. To run the end-to-end check against staging:

```bash
set -a; . ./.staging.vars; set +a; BASE_URL=https://staging.lacuna-app.com pnpm test:e2e
```

## Backups and restore

**Time Travel** (built into D1, nothing to set up) can put a database back to any minute of the last
7 days on the Workers Free plan, or 30 days on Workers Paid. A restore is reversible: it prints the
bookmark to go back to. Try it on staging first.

```bash
pnpm wrangler d1 time-travel info vocab --timestamp 2026-12-04T06:00:00Z
```

```bash
pnpm wrangler d1 time-travel restore vocab --bookmark <bookmark from the command above>
```

Use `lacuna-staging --env staging` instead of `vocab` for staging. Restoring cancels in-flight queries.

**File backups** cover longer than Time Travel. This exports the production database to
`backups/lacuna-<date>.sql` (git-ignored: it holds personal data):

```bash
pnpm db:backup
```

To load an export into a database, empty or new:

```bash
pnpm wrangler d1 execute vocab --remote --file backups/lacuna-<date>.sql
```

## Connect it to an assistant

Any assistant that connects to remote MCP servers with OAuth works; the dashboard's guide (`/app/conectar`)
shows the steps for Claude and ChatGPT with screenshots, and generic ones for the rest. In the dashboard, the
assistants connected to an account are named from their OAuth client (`src/shared/assistants.ts`).

**ChatGPT** (tested with Plus): on chatgpt.com or in the desktop app, **Settings → Plugins → Add → Add custom
MCP server**, with `https://lacuna-app.com/mcp` and OAuth. Once added, it works in the phone app too.

### Claude

1. In claude.ai (web or desktop): **Settings → Connectors → Add custom connector** (in newer apps: **Plugins → Add → Custom connector**).
2. URL: `https://lacuna-app.com/mcp` (or your own domain followed by `/mcp`). Leave the OAuth fields empty.
3. Click **Connect**: a Lacuna page asks you to **Continue with Google** (or shows the account you're signed
   in with). Press **Connect**.
4. Open the mobile app, start a chat with the connector enabled and try voice mode.

**First test (voice, phone):** say *"What words do I have to practise?"*. If Claude calls
`get_practice_words`, voice mode can use the connector. If it works in typed chat but not in voice, that is
a known Claude app issue ([anthropics/claude-ai-mcp#1368](https://github.com/anthropics/claude-ai-mcp/issues/1368)),
not this server.

### Recommended: a Claude Project

Create a Project (e.g. "English speaking practice"), enable the connector in it and paste
[`docs/project-instructions.md`](docs/project-instructions.md) as its instructions. Start your voice
conversations inside that Project.

## Local development

Lacuna uses [pnpm](https://pnpm.io) (see `packageManager` in `package.json`). `pnpm-workspace.yaml` hardens
installs: new releases must be at least a day old (`minimumReleaseAge`) and dependency install scripts are
blocked unless reviewed and allowed (`allowBuilds`).

```bash
pnpm install
```

```bash
pnpm db:migrate:local
```

Create `.dev.vars` (git-ignored) with `SESSION_SECRET="<32+ random characters>"` and
`OWNER_PASSWORD="local-dev-password-123"` (the e2e check signs in with it). For Google sign-in locally, add
`GOOGLE_CLIENT_ID` of the dev client and run `sh scripts/set-dev-google.sh`, which stores its secret and
`OWNER_EMAIL`. Then start Vite, which also runs the Worker in workerd with local D1 and KV, at
http://localhost:5173:

```bash
pnpm dev
```

```bash
pnpm typecheck
```

With the dev server running, the end-to-end check walks the whole OAuth flow the way claude.ai does and
exercises every tool:

```bash
pnpm test:e2e
```

Isolation between users (each deck only ever sees its own words, through the MCP tools and the dashboard
API) is covered by tests against an in-memory D1 with the real migrations:

```bash
pnpm test
```

GitHub Actions runs the same checks on every push to `main` and every pull request
(`.github/workflows/ci.yml`): typecheck, build, then the end-to-end check against a local server.

Run it against the deployed Worker with `BASE_URL=https://… OWNER_PASSWORD=… pnpm test:e2e`
(it creates and then deletes one test word, and its rate-limit checks lock your IP out of the password
pages for a minute).

## Monitoring

- **Alert email.** Every response of 500 or more, and every uncaught exception, adds one to a per-minute
  count in D1 (`error_counts`, only numbers, kept 7 days). Every 10 minutes a scheduled check sums the last
  10; at `ALERT_ERRORS` (10) it emails the administrator, at most once an hour, through Email Routing's
  `send_email` binding (`ALERT_EMAIL`), from `alertas@lacuna-app.com`. The address it goes to must be a
  verified destination in Email Routing and is a secret, so it stays out of git:
  `pnpm wrangler secret put ALERT_TO` (and `--env staging`). Without it, the alert is only logged.
- **OAuth clean-up.** Once a day the Worker runs the OAuth library's `purgeExpiredData()` in a few batches,
  keeping its place in KV, so expired and orphaned grants and tokens don't pile up.
- **Usage panel.** `/app/uso`, only for the owner account: users, active users, words saved and reviews per
  day, counts only (`src/worker/usage.ts`).

## Security notes

- Accounts come from Google; Lacuna stores no passwords. Every query on words and reviews is scoped to the
  signed-in user (`src/worker/deck.ts`), and `pnpm test` checks that no user can reach another's deck.
- While the Google app is in "Testing", only the test users added in Google Cloud can sign in.
- Sessions are signed cookies (HMAC with `SESSION_SECRET`), 30 days; the Google sign-in uses PKCE, state and
  nonce, and only ever returns to a path on the same site.
- Tokens, codes and client secrets are stored only as hashes in KV; access tokens refresh while in use and
  the grant expires after 90 idle days.
- Where the owner password fallback is on (local, staging), attempts are rate limited per IP: 5 a minute on the dashboard login and 5 a minute on the
  connector's authorize page (Cloudflare's rate limiting binding, `LOGIN_LIMITER`). Wrong passwords also
  wait 1.5 s before answering. MCP calls have their own limit per user (see "Usage limits"). Cloudflare's limiter is approximate and applies
  with a short delay, so a quick burst can get a few more tries before it blocks; sustained guessing is blocked.

## Support Lacuna

Lacuna is free and has no ads. If it helps you, you can help pay for the servers on
[Ko-fi](https://ko-fi.com/yeikobu) or through [GitHub Sponsors](https://github.com/sponsors/yeikobu).

## Contributing and security

Issues and pull requests are welcome, in Spanish or English: see [CONTRIBUTING.md](CONTRIBUTING.md) for how to
set up, check and propose a change. Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## License

Copyright (C) 2026 yeikobu and contributors.

Lacuna is free software: you can redistribute it and/or modify it under the terms of the
[GNU Affero General Public License, version 3](LICENSE), as published by the Free Software Foundation.

In short: you can use, modify, host and even charge for Lacuna, but if you distribute a modified version or
let people use it over a network, you must share its source code under the same license.
