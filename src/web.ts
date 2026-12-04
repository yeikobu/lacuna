import { dashboardData, renderDashboard, type DashboardFilters } from './dashboard';
import { clearedCookie, guessDelay, hasSession, passwordMatches, sessionCookie } from './session';

interface WebEnv {
  DB: D1Database;
  OWNER_PASSWORD: string;
}

/** The dashboard and its sign-in. Returns null for paths it doesn't own. */
export async function handleWeb(request: Request, env: WebEnv): Promise<Response | null> {
  const url = new URL(request.url);

  if (url.pathname === '/login') {
    if (request.method === 'GET') return html(loginPage(), 200);
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });
    const form = await request.formData();
    if (!(await passwordMatches(String(form.get('password') ?? ''), env.OWNER_PASSWORD))) {
      await guessDelay();
      return html(loginPage('Contraseña incorrecta.'), 401);
    }
    return new Response(null, {
      status: 303,
      headers: { Location: '/', 'Set-Cookie': await sessionCookie(env.OWNER_PASSWORD) },
    });
  }

  if (url.pathname === '/logout' && request.method === 'POST') {
    if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 });
    return new Response(null, { status: 303, headers: { Location: '/login', 'Set-Cookie': clearedCookie() } });
  }

  if (url.pathname === '/' && request.method === 'GET') {
    if (!(await hasSession(request, env.OWNER_PASSWORD))) {
      return new Response(null, { status: 303, headers: { Location: '/login' } });
    }
    const status = url.searchParams.get('status') ?? '';
    const filters: DashboardFilters = {
      q: (url.searchParams.get('q') ?? '').trim().slice(0, 120),
      status: (['new', 'learning', 'review', 'suspended', 'due'].includes(status) ? status : '') as DashboardFilters['status'],
    };
    const nonce = crypto.randomUUID().replace(/-/g, '');
    const body = renderDashboard(await dashboardData(env.DB, filters), filters, nonce);
    return html(body, 200, nonce, 'wide');
  }

  return null;
}

/** Forms post only from this site (SameSite=Lax already blocks cross-site cookies on POST). */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !origin || origin === new URL(request.url).origin;
}

function loginPage(error = ''): string {
  return `
<main class="narrow">
  <h1>Lacuna</h1>
  <p class="sub">Escribe tu contraseña para ver tu progreso.</p>
  ${error ? `<p class="notice" role="alert">${error}</p>` : ''}
  <form method="post" action="/login" class="login">
    <label>Contraseña <input type="password" name="password" autocomplete="current-password" required autofocus></label>
    <button>Entrar</button>
  </form>
</main>`;
}

function html(body: string, status: number, nonce?: string, width: 'wide' | 'narrow' = 'narrow'): Response {
  const csp = [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    nonce ? `script-src 'nonce-${nonce}'` : '',
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
  ]
    .filter(Boolean)
    .join('; ');
  return new Response(
    `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lacuna</title><style>${CSS}</style></head>
<body class="${width}">${body}</body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': csp,
        'X-Frame-Options': 'DENY',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'same-origin',
      },
    },
  );
}

// Palette: chart roles from the dataviz reference palette (light + dark selected separately).
// Status stages use an ordinal blue ramp (validated: light 250/450/650, dark 600/400/200).
const CSS = `
:root {
  color-scheme: light;
  --page: #f9f9f9; --surface: #ffffff; --ink: #191919; --ink-2: #666666;
  --grid: #e7e7e7; --axis: #c2c2c2; --border: rgba(11,11,11,0.10);
  --accent: #2370cd; --accent-ink: #ffffff;
  --s-ok: #257de0; --s-fail: #f47230;
  --st-new: #84b9f3; --st-new-ink: #0b0b0b;
  --st-learning: #257de0; --st-learning-ink: #ffffff;
  --st-review: #0f4a96; --st-review-ink: #ffffff;
  --st-suspended: #c2c2c2;
  --wash: rgba(11,11,11,0.04);
}
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --page: #0b0b0b; --surface: #191919; --ink: #efefef; --ink-2: #9c9c9c;
    --grid: #303030; --axis: #474747; --border: rgba(255,255,255,0.10);
    --accent: #338ced; --accent-ink: #ffffff;
    --s-ok: #338ced; --s-fail: #e76624;
    --st-new: #1757ac; --st-new-ink: #ffffff;
    --st-learning: #338ced; --st-learning-ink: #ffffff;
    --st-review: #9dc8f7; --st-review-ink: #0b0b0b;
    --st-suspended: #474747;
    --wash: rgba(255,255,255,0.05);
  }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--page); color: var(--ink); font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; padding: 24px 16px 64px; }
body.wide > * { max-width: 960px; margin-left: auto; margin-right: auto; }
.narrow { max-width: 380px; margin: 14vh auto 0; }
h1 { font-size: 22px; font-weight: 600; margin: 0; }
h2 { font-size: 15px; font-weight: 600; margin: 0 0 2px; }
.sub, .muted { color: var(--ink-2); }
.sub { margin: 0 0 12px; font-size: 13px; }
button { font: inherit; padding: 9px 16px; border-radius: 8px; border: 0; background: var(--accent); color: var(--accent-ink); cursor: pointer; font-weight: 500; }
button.link { background: none; color: var(--ink-2); padding: 6px 0; }
button.link:hover { color: var(--ink); }
input, select { font: inherit; color: inherit; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 9px 12px; }
input:focus-visible, select:focus-visible, button:focus-visible, summary:focus-visible, [tabindex]:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.login label { display: block; margin: 20px 0 16px; color: var(--ink-2); font-size: 13px; }
.login input { display: block; width: 100%; margin-top: 6px; font-size: 16px; }
.login button { width: 100%; }
.notice { padding: 10px 12px; border-radius: 8px; background: var(--wash); border: 1px solid var(--border); }

.top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 18px 20px; margin-top: 16px; }
.hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 16px; align-items: stretch; }
.hero-figure { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 18px 20px; display: flex; flex-direction: column; justify-content: center; }
.hero-value { font-size: 52px; font-weight: 600; line-height: 1.05; letter-spacing: -0.02em; }
.hero-label { color: var(--ink-2); font-size: 13px; margin-top: 6px; }
.tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.tile { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; }
.tile-label { color: var(--ink-2); font-size: 13px; }
.tile-value { font-size: 24px; font-weight: 600; }
@media (max-width: 640px) { .hero { grid-template-columns: 1fr; } .hero-value { font-size: 48px; } }

.segbar { display: flex; gap: 2px; height: 28px; margin: 12px 0 10px; }
.seg { min-width: 4px; border-radius: 4px; display: flex; align-items: center; padding: 0 8px; font-size: 12px; font-weight: 600; cursor: default; }
.seg:hover { filter: brightness(1.08); }
.seg-new { background: var(--st-new); color: var(--st-new-ink); }
.seg-learning { background: var(--st-learning); color: var(--st-learning-ink); }
.seg-review { background: var(--st-review); color: var(--st-review-ink); }
.legend { list-style: none; display: flex; flex-wrap: wrap; gap: 6px 18px; padding: 0; margin: 0; font-size: 13px; color: var(--ink-2); }
.legend li { display: flex; align-items: center; gap: 6px; }
.legend strong { color: var(--ink); font-weight: 600; }
.swatch { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
.swatch.s-ok { background: var(--s-ok); } .swatch.s-fail { background: var(--s-fail); }

.grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.grid2 .card { margin-top: 16px; }
@media (max-width: 760px) { .grid2 { grid-template-columns: 1fr; } }
.chart { margin-top: 10px; }
.cols { width: 100%; height: auto; display: block; overflow: visible; }
.cols .grid { stroke: var(--grid); stroke-width: 1; }
.cols .axis { stroke: var(--axis); stroke-width: 1; }
.cols .tick { fill: var(--ink-2); font-size: 11px; font-variant-numeric: tabular-nums; }
.cols .bar.s-ok { fill: var(--s-ok); } .cols .bar.s-fail { fill: var(--s-fail); }
.cols .hit { fill: transparent; } .cols .hit.on { fill: var(--wash); }
.table-view { margin-top: 8px; font-size: 13px; color: var(--ink-2); }
.table-view summary { cursor: pointer; }
.table-view table { border-collapse: collapse; margin-top: 8px; width: 100%; font-variant-numeric: tabular-nums; color: var(--ink); }
.table-view th, .table-view td { text-align: left; padding: 4px 8px 4px 0; border-bottom: 1px solid var(--grid); }
.table-view th { color: var(--ink-2); font-weight: 500; }

.tooltip { position: fixed; z-index: 10; pointer-events: none; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; font-size: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.12); }
.tip-row { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.tip-row strong { font-weight: 600; font-variant-numeric: tabular-nums; }
.tip-row span { color: var(--ink-2); }
.tip-row:first-child strong { font-weight: 500; color: var(--ink-2); }
.tip-key { width: 12px; height: 2px; border-radius: 1px; }
.tip-key.s-ok { background: var(--s-ok); } .tip-key.s-fail { background: var(--s-fail); }

.hardest { margin: 10px 0 0; padding-left: 20px; }
.hardest li { padding: 4px 0; }
.hardest li span:first-child { font-weight: 500; margin-right: 8px; }

.filters { display: flex; gap: 8px; margin: 12px 0 8px; flex-wrap: wrap; }
.filters input { flex: 1 1 220px; }
.words { list-style: none; padding: 0; margin: 0; }
.word { border-top: 1px solid var(--grid); }
.word summary { list-style: none; display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; cursor: pointer; }
.word summary::-webkit-details-marker { display: none; }
.word details.plain summary { cursor: default; }
.word-main { min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.term { font-weight: 600; font-size: 16px; }
.kind { font-size: 12px; color: var(--ink-2); }
.meaning { flex-basis: 100%; color: var(--ink-2); font-size: 14px; }
.word-meta { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font-size: 12px; color: var(--ink-2); white-space: nowrap; }
.pill { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; color: var(--ink); }
.pill .dot { width: 8px; height: 8px; border-radius: 50%; }
.pill-new .dot { background: var(--st-new); } .pill-learning .dot { background: var(--st-learning); }
.pill-review .dot { background: var(--st-review); } .pill-suspended .dot { background: var(--st-suspended); }
.word-extra { padding: 0 0 14px; font-size: 14px; }
.word-extra p { margin: 4px 0; }
.word-extra .k { display: inline-block; min-width: 72px; color: var(--ink-2); font-size: 12px; margin-right: 8px; }
.empty { color: var(--ink-2); margin: 12px 0 4px; }
.foot { margin-top: 28px; text-align: center; font-size: 12px; color: var(--ink-2); }
.foot a { color: inherit; }
@media (max-width: 560px) { .word summary { flex-direction: column; gap: 6px; } .word-meta { align-items: flex-start; flex-direction: row; gap: 10px; } }
`;
