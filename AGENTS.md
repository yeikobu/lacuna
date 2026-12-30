# Lacuna: guide for agents

Read this before changing anything in this repository. Lacuna is a free, open-source (AGPL-3.0)
service: an AI assistant (Claude, ChatGPT or any other that connects to MCP servers) saves the English words a
learner is missing and practises them later, by voice or in
writing. It runs on Cloudflare Workers (D1, KV) with a React dashboard and a static landing page.
The product speaks Spanish and English to the learner (task 4.7); code, comments and commit messages are in
English.

## Design language (the rule that matters most)

Every screen is one product. The landing (`/`), the app (`/app/`: login, welcome, the sections, windows),
the 404 page and the page an assistant opens to connect (`/authorize`, HTML in `src/worker/index.ts`) share one
design language. A change to how something looks is made so that it holds everywhere, never on one page.

- **One source of truth.** `src/client/tokens.css` (colours, light and dark) and `src/client/brand.css`
  (fonts, the cta blue, easing curves, selection, headings, the brand mark) are imported by both
  `src/landing/landing.css` and `src/client/styles.css`. Add a shared value there, never as a local copy.
  The `/authorize` page cannot import CSS (strict CSP, served by the Worker), so its inline styles copy
  these values: when a token changes, change `layout()` in `src/worker/index.ts` too.
- **The brand.** The mark is an L with its missing piece: a blue tile (`#2370cd`), two white rounded bars
  and an orange piece (`#f47230`) in the bottom-left corner (`public/favicon.svg`). Every page shows it at
  the top as the mark plus the wordmark "Lacuna" in the display face: `.brand` in `brand.css`, the
  `<Brand />` component in the app, the inline SVG on `/authorize`. Never a bare "Lacuna" heading.
  Icons: `favicon.svg` (vector, for tabs), `favicon.ico`, `apple-touch-icon.png`, `icon-192/512.png`
  (polished render of the same mark) and `site.webmanifest`, linked from every page's head.
- **Type.** Headings and the wordmark use Bricolage Grotesque (`--display`, self-hosted in `public/fonts/`,
  weights 600 to 800); so do the landing's big numbers. Body text uses the system font (`--text`). In the
  app, figures, labels and data stay in the system font with `tabular-nums`: the display face is for the
  brand and page and card titles only. Tracking on headings -0.02em to -0.03em; `text-wrap: balance` on
  headings, `pretty` on paragraphs.
- **Colour.** Blue is the brand and the action, orange is the missing piece (and failures in charts). In
  the app the orange piece (`.piece`, `--piece`) marks what is still to do, such as the words due today;
  nothing else uses it.
  Buttons fill with `--cta` (`#2370cd`, white text at 4.9:1 in light and dark), never the lighter dark-mode
  accent. Text contrast at least 4.5:1 (3:1 for large text). Light and dark follow the system and both
  must look finished; in the app the learner can override it ("Modo oscuro", in the sidebar and in
  Ajustes: `lib/theme.ts` sets `data-theme` on `<html>`, `app/index.html` applies it before the first
  paint). So every colour token is written as `light-dark(light, dark)` in `tokens.css`, never inside a
  `prefers-color-scheme` query.
- **Buttons and links.** Buttons: 10px radius (12px for large landing buttons), weight 600, step up 1px on
  hover (fine pointers only) and press to `scale(0.97)`. Three kinds and no more: primary (`--cta` fill),
  secondary (surface fill with a 1px inset border: `.secondary` / `.button-secondary` in the app,
  `.button.secondary` on the landing) and destructive (`--danger`, `#c42b1c`, white text at 5.6:1).
  Deleting always asks first, in a small window that names what goes and offers the gentler option.
  Text links and header links: no underline at rest, a 1px underline that draws on hover. Focus: a 2px
  accent outline, never removed.
- **Motion.** Purposeful and quick: `--ease-out` for hover, press and exits, `--ease-enter` for things
  settling on load, `--ease-drawer` for windows coming in, `--ease-spring` (a small overshoot) only for a
  toggle landing, such as the knob of the "Modo oscuro" switch. Exits are faster than entrances. Animate
  transform and opacity (plus a small blur on entrances), never layout. Everything has a
  `prefers-reduced-motion` version (a short fade or nothing). No scroll-triggered reveals.
- **What to do now.** Each screen of the app has one primary button, for the thing to do next, and it is in reach
  without scrolling (on phones, a lesson's stays above the tab bar). What starts practice says "tu asistente" /
  "your assistant" and asks which one on pressing it (`<PracticeButton>`); then it opens that assistant itself,
  with the text copied in case it opens empty. A row that opens or leads somewhere
  is pressable whole and says so with a chevron; it shows one state, and the rest on opening it.
- **Say it, save it, show it.** A card about figures is headed by its conclusion ("Aciertas el 91 % de tus
  repasos"), with the chart as the proof. Settings save themselves and say so: no save buttons in Ajustes. While
  something loads, its shape is there (`Skeleton.tsx`), never a blank page. Anything pressed by a finger is 44px
  tall, fields are 16px, and the text of a chart keeps its size on a phone.
- **App structure.** The app is a shell (`Dashboard.tsx`): a sidebar on wide screens (Inicio, Lecciones,
  Palabras, Progreso, then Conectar asistente and Ajustes, the account at the bottom) and a tab bar at the bottom on
  phones (Inicio, Lecciones, Palabras, Progreso, Ajustes; Conectar asistente is reached from Ajustes and from Inicio until
  an assistant is connected). Each section is a page with its own address under `/app/` (`lib/router.tsx`; the
  Worker serves `app/index.html` for them, see `APP_SECTION`), headed by `<PageHead>`, which takes focus
  after moving between sections. Moving between sections is instant: no page transitions. A new section
  means a route, a sidebar item and, if it is one of the five most used, a tab. The sidebar and the tab bar
  never go away while someone is signed in: what a section opens (a lesson) is a page inside the shell, with its
  section still marked, never a page of its own.
- **Windows.** Short, focused tasks open as windows over the page (`Modal.tsx`, native `<dialog>`): editing
  or deleting a word. Whole areas (Ajustes, Conectar asistente) are sections, not windows. Windows come in at
  340ms and leave at 180ms, as a sheet from the bottom on phones. Esc, the close button and the backdrop
  close them; focus returns to the opener.
- **Layout.** Content and dividing lines share the same edges. Cards: 14px radius, one elevation
  (a border, or a soft shadow with an offset), never both stacked on nested cards. Check every change
  at desktop and at 375px wide, in light and dark.
- **Copy.** Spanish, addressing the learner as "tú", and British English, both plain and specific. Headings
  name a thing; buttons are a verb and an object ("Crear cuenta gratis", "Create a free account"). No hype
  words, no invented facts or figures, no captions under pictures. An assistant's own UI (Claude's, ChatGPT's) is named with the labels
  the user really sees.
- **Any assistant, not only Claude.** Lacuna works with any AI assistant that connects to MCP servers. General
  copy says "tu asistente" / "your assistant"; Claude or ChatGPT are named only where the text is about that
  assistant (its guide, its screenshots) or as examples ("Claude, ChatGPT…"). Voice mode is recommended for
  speaking practice, without promising it works in every assistant.
- **Two languages, every time.** Every visible word exists in Spanish and English; add both in the same
  change. The app's words live in `src/client/i18n/es.tsx` (the source; its type makes `en.tsx` match key
  for key), read with `useT()`; dates and numbers go through the catalogue (`t.fmt`, `t.number`), never a
  hard-coded `'es'`. The Worker's own pages take theirs from `src/worker/copy.ts`; word statuses and kinds
  from `src/shared/labels.ts`. The landing is two files with the same structure, `index.html` (/) and
  `en/index.html` (/en/), and so are the 404 page, the privacy policy (`privacidad.html`, `en/privacy.html`)
  the terms (`terminos.html`, `en/terms.html`) and the help (`ayuda.html`, `en/help.html`): change both together, and the "Última actualización"
  date on both. The privacy policy states facts (what is stored, where, for how long): a change to what
  Lacuna stores, a new provider or a new cookie means updating it in the same change. The language is the learner's
  choice (the `lacuna-lang` cookie, set in Ajustes or by the landing's language link) or else the
  browser's first language (`src/shared/locale.ts`); paths stay the same in both.
- **Images.** Screenshots of an assistant or of a user's account are cropped so no email, other chats or other
  connectors show. Generated or edited media keeps the real product as it is.

## Working in this repository

- **pnpm only, never npm** (`pnpm install`, `pnpm dlx` for one-off tools). Node 24 (`.nvmrc`).
- Checks before any commit: `pnpm typecheck`, `pnpm test` and, with `pnpm dev` running, `pnpm test:e2e`.
- Deploy order: staging first (`pnpm run deploy:staging`), check it, then production (`pnpm run deploy`) from
  a clean tree that matches the pushed commit. Never a bare `wrangler deploy`: `scripts/deploy.mjs`
  deploys the new files before the pages that ask for them and keeps the earlier ones, so no one gets a page
  without its files, and waits until the site has settled.
  A new page gets `src/client/recover.js` from `vite.config.ts` by being one of its inputs. Migrations: `pnpm db:migrate:staging`, then `pnpm db:backup` and
  `pnpm db:migrate:remote` for production.
- Commit and push only when the user asks. Never commit secrets (`.dev.vars`, `.staging.vars`) or the
  learner's personal data, and never put the user's email in commits, requests to outside services or
  published images.
- Every SQL query on words and reviews goes through `Deck` (`src/worker/deck.ts`), scoped to one user. The
  one exception is the administrator's usage panel (`src/worker/usage.ts`): it only counts across users and
  never returns a row, a term, an email or an id. Keep it that way.
- Lessons: the roadmap (order, levels, which are written) is `src/shared/lessons.ts`; each one's grammar and
  words are in `src/client/lessons/roadmap.ts`, and a lesson is written from them. A lesson is passed only by
  meeting every goal of its mission: the assistant records it (`record_lesson`) or the learner marks it. To
  write one: its content in `src/client/lessons/` (added to `index.ts`) and its id in `READY`. A1 scripts share
  `beginnerScript` and A2 ones `elementaryScript` (`script.ts`). A variation changes the
  scene, never the goals. Try every new script in a real conversation before it ships.
- Scheduled tasks (`scheduled` in `src/worker/index.ts`, crons in `wrangler.jsonc`): every 10 minutes the
  error check for the alert email (`src/worker/alerts.ts`), once a day the purge of expired OAuth data.
- The demo video is a HyperFrames project in `video/`; see the README.
