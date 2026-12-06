# Contributing to Lacuna

Thanks for wanting to help. Lacuna is a free, open-source service: an AI assistant (Claude, ChatGPT or any other
that connects to MCP servers) saves the English words a learner is missing and practises them later, by voice or
in writing. It is run by one person, so small, focused changes with a clear reason are the easiest to take in.

You can write issues and pull requests in **Spanish or English**. Code, comments and commit messages are in
English; the product speaks Spanish and English to the learner.

## Before you start

- **A bug or a small fix:** open a pull request directly, or an issue if you're not going to fix it yourself.
- **A new feature or a larger change:** open an issue first (the "Proposal" template) so we can agree on it
  before you spend time on it.
- **A security problem:** don't open an issue. Follow [SECURITY.md](SECURITY.md).

Read [AGENTS.md](AGENTS.md) before changing anything. It holds the rules this codebase follows; the most
important ones:

- **One design language** for the landing, the app and the page an assistant opens to connect. A visual change is
  made so it holds everywhere, from the shared tokens in `src/client/tokens.css` and `src/client/brand.css`.
- **Two languages, every time.** Every visible word exists in Spanish and English and is added in the same
  change (`src/client/i18n/es.tsx` is the source, `en.tsx` must match it).
- **Every query on words and reviews goes through `Deck`** (`src/worker/deck.ts`), scoped to one user.
- **The privacy policy states facts.** A change to what Lacuna stores, a new provider or a new cookie updates
  `privacidad.html` and `en/privacy.html` in the same change.

## Setting up

You need Node 24 (see `.nvmrc`) and [pnpm](https://pnpm.io). Use pnpm only, never npm.

```bash
pnpm install
```

```bash
pnpm db:migrate:local
```

Create a `.dev.vars` file (it is git-ignored) with a session secret and a local password; the end-to-end check
signs in with that password:

```bash
SESSION_SECRET="<32 or more random characters>"
OWNER_PASSWORD="local-dev-password-123"
```

Then start the dev server, which runs the Worker with a local D1 database and KV, at http://localhost:5173:

```bash
pnpm dev
```

Google sign-in isn't needed to work locally: the dashboard offers the password above. If you want it, see
"Local development" in the [README](README.md).

## Checking your change

Run all three before opening a pull request; CI runs the same on every pull request.

```bash
pnpm typecheck
```

```bash
pnpm test
```

With `pnpm dev` running, the end-to-end check walks the whole flow the way claude.ai does (OAuth, every MCP
tool, the dashboard API and the pages):

```bash
pnpm test:e2e
```

Wait a minute between two end-to-end runs: they hit the per-user limit of MCP requests a minute on purpose.

For anything you can see, look at it in the browser at desktop width and at 375px, in light and dark mode,
and in Spanish and English (Settings → "Lacuna's language").

## Pull requests

- One change per pull request, with a title that says what it does.
- Say why in the description, and how you checked it. The template asks for both.
- Commit messages in English: a short first line in the imperative ("Add …", "Fix …"), then the why.
- Don't commit secrets (`.dev.vars`, `.staging.vars`), database backups or anyone's personal data. Screenshots
  of an assistant or of an account must not show an email, other chats or other connectors.
- New behaviour comes with a test: `tests/` (Vitest, against a real in-memory D1) or `scripts/e2e.mjs`.

Deploys to staging and production are done by the maintainer.

## Licence

Lacuna is licensed under the [GNU AGPL-3.0](LICENSE). By contributing, you agree that your contribution is
licensed under the same licence.
