# Lacuna: guide for agents

Read this before changing anything in this repository. Lacuna is a free, open-source (AGPL-3.0)
service: Claude saves the English words a learner is missing and practises them later, by voice or in
writing. It runs on Cloudflare Workers (D1, KV) with a React dashboard and a static landing page.
The product is in Spanish for the learner; code, comments and commit messages are in English.

## Design language (the rule that matters most)

Every screen is one product. The landing (`/`), the app (`/app/`: login, welcome, dashboard, windows),
the 404 page and the page Claude opens to connect (`/authorize`, HTML in `src/worker/index.ts`) share one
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
- **Type.** Headings, the wordmark and big numbers use Bricolage Grotesque (`--display`, self-hosted in
  `public/fonts/`, weights 600 to 800). Body text uses the system font (`--text`). Tracking on headings
  -0.02em to -0.03em; `text-wrap: balance` on headings, `pretty` on paragraphs.
- **Colour.** Blue is the brand and the action, orange is the missing piece (and failures in charts).
  Buttons fill with `--cta` (`#2370cd`, white text at 4.9:1 in light and dark), never the lighter dark-mode
  accent. Text contrast at least 4.5:1 (3:1 for large text). Light and dark follow the system and both
  must look finished.
- **Buttons and links.** Buttons: 10px radius (12px for large landing buttons), weight 600, step up 1px on
  hover (fine pointers only) and press to `scale(0.97)`. Three kinds and no more: primary (`--cta` fill),
  secondary (surface fill with a 1px inset border: `.secondary` / `.button-secondary` in the app,
  `.button.secondary` on the landing) and destructive (`--danger`, `#c42b1c`, white text at 5.6:1).
  Deleting always asks first, in a small window that names what goes and offers the gentler option.
  Text links and header links: no underline at rest, a 1px underline that draws on hover. Focus: a 2px
  accent outline, never removed.
- **Motion.** Purposeful and quick: `--ease-out` for hover, press and exits, `--ease-enter` for things
  settling on load, `--ease-drawer` for windows coming in. Exits are faster than entrances. Animate
  transform and opacity (plus a small blur on entrances), never layout. Everything has a
  `prefers-reduced-motion` version (a short fade or nothing). No scroll-triggered reveals.
- **Windows.** Settings and other secondary panels open as windows over the page (`Modal.tsx`, native
  `<dialog>`), not as sections that push content down: 340ms in, 180ms out, a sheet from the bottom on
  phones. Esc, the close button and the backdrop close them; focus returns to the opener.
- **Layout.** Content and dividing lines share the same edges. Cards: 14px radius, one elevation
  (a border, or a soft shadow with an offset), never both stacked on nested cards. Check every change
  at desktop and at 375px wide, in light and dark.
- **Copy.** Spanish, addressing the learner as "tú", plain and specific. Headings name a thing; buttons
  are a verb and an object ("Crear cuenta gratis"). No hype words, no invented facts or figures, no
  captions under pictures. Claude's own UI is named with the labels the user really sees.
- **Images.** Screenshots of Claude or of a user's account are cropped so no email, other chats or other
  connectors show. Generated or edited media keeps the real product as it is.

## Working in this repository

- **pnpm only, never npm** (`pnpm install`, `pnpm dlx` for one-off tools). Node 24 (`.nvmrc`).
- Checks before any commit: `pnpm typecheck`, `pnpm test` and, with `pnpm dev` running, `pnpm test:e2e`.
- Deploy order: staging first (`pnpm run deploy:staging`, then `pnpm build` so local wrangler commands
  target production again), check it, then production (`pnpm run deploy`) from a clean tree that
  matches the pushed commit. Migrations: `pnpm db:migrate:staging`, then `pnpm db:backup` and
  `pnpm db:migrate:remote` for production.
- Commit and push only when the user asks. Never commit secrets (`.dev.vars`, `.staging.vars`) or the
  learner's personal data, and never put the user's email in commits, requests to outside services or
  published images.
- Every SQL query on words and reviews goes through `Deck` (`src/worker/deck.ts`), scoped to one user.
- The demo video is a HyperFrames project in `video/`; see the README.
