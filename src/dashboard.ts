import type { WordRow } from './db';
import { parseCard } from './srs';

// ---------------------------------------------------------------------------------------------
// Data. Day buckets (reviews per day, streak, upcoming) depend on the viewer's timezone, so the
// server sends timestamps and the page buckets them in the browser.

export interface DashboardFilters {
  q: string;
  status: '' | 'new' | 'learning' | 'review' | 'suspended' | 'due';
}

const STATUS_SQL: Record<Exclude<DashboardFilters['status'], ''>, string> = {
  new: 'suspended = 0 AND state = 0',
  learning: 'suspended = 0 AND state IN (1, 3)',
  review: 'suspended = 0 AND state = 2',
  suspended: 'suspended = 1',
  due: 'suspended = 0 AND state != 0 AND due_at <= ?2',
};

export async function dashboardData(db: D1Database, filters: DashboardFilters) {
  const now = Date.now();
  const day = 86_400_000;
  const [counts, reviews, upcoming, hardest, words] = await db.batch([
    db.prepare(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state = 0 THEN 1 END), 0) AS new,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state IN (1, 3) THEN 1 END), 0) AS learning,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state = 2 THEN 1 END), 0) AS review,
              COALESCE(SUM(suspended), 0) AS suspended,
              COALESCE(SUM(CASE WHEN suspended = 0 AND state != 0 AND due_at <= ?1 THEN 1 END), 0) AS due_now
       FROM words`,
    ).bind(now),
    db.prepare('SELECT reviewed_at AS t, rating AS r FROM reviews WHERE reviewed_at >= ? ORDER BY reviewed_at')
      .bind(now - 400 * day),
    db.prepare('SELECT due_at AS t FROM words WHERE suspended = 0 AND state != 0 AND due_at < ?')
      .bind(now + 15 * day),
    db.prepare(
      `SELECT w.term, COUNT(*) AS forgotten FROM reviews r JOIN words w ON w.id = r.word_id
       WHERE r.rating = 1 GROUP BY r.word_id ORDER BY forgotten DESC, MAX(r.reviewed_at) DESC LIMIT 5`,
    ),
    wordQuery(db, filters, now),
  ]);
  return {
    now,
    counts: counts!.results[0] as Record<'total' | 'new' | 'learning' | 'review' | 'suspended' | 'due_now', number>,
    reviews: reviews!.results as { t: number; r: number }[],
    upcoming: (upcoming!.results as { t: number }[]).map((row) => row.t),
    hardest: hardest!.results as { term: string; forgotten: number }[],
    words: words!.results as unknown as WordRow[],
  };
}

function wordQuery(db: D1Database, { q, status }: DashboardFilters, now: number) {
  const where: string[] = [];
  if (q) {
    where.push(`(term LIKE ?1 ESCAPE '\\' OR meaning LIKE ?1 ESCAPE '\\' OR translation LIKE ?1 ESCAPE '\\'
                 OR example LIKE ?1 ESCAPE '\\' OR context LIKE ?1 ESCAPE '\\')`);
  }
  if (status) where.push(STATUS_SQL[status]);
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  // Numbered parameters: bind exactly as many as the highest index used.
  const params = status === 'due' ? [pattern, now] : q ? [pattern] : [];
  return db
    .prepare(
      `SELECT * FROM words ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY created_at DESC LIMIT 300`,
    )
    .bind(...params);
}

// ---------------------------------------------------------------------------------------------
// Rendering.

const escape = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const STATUS_LABEL = { new: 'Nueva', learning: 'Aprendiendo', review: 'Consolidada', suspended: 'Pausada' } as const;

function wordStatus(row: WordRow): keyof typeof STATUS_LABEL {
  if (row.suspended) return 'suspended';
  if (row.state === 0) return 'new';
  if (row.state === 2) return 'review';
  return 'learning';
}

function relative(now: number, at: number): string {
  const minutes = Math.round((at - now) / 60_000);
  if (minutes <= 0) return 'ahora';
  if (minutes < 60) return `en ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `en ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 60) return days === 1 ? 'mañana' : `en ${days} días`;
  const months = Math.round(days / 30);
  return `en ${months} ${months === 1 ? 'mes' : 'meses'}`;
}

const KIND_LABEL: Record<string, string> = {
  word: 'palabra',
  phrasal_verb: 'phrasal verb',
  collocation: 'colocación',
  idiom: 'expresión idiomática',
  expression: 'expresión',
  grammar: 'gramática',
};

function wordItem(row: WordRow, now: number): string {
  const status = wordStatus(row);
  const card = parseCard(row.srs);
  const next =
    status === 'new' ? 'Sin practicar' : status === 'suspended' ? '' : `Repaso ${relative(now, row.due_at)}`;
  const extra = [
    row.example && `<p><span class="k">Ejemplo</span>${escape(row.example)}</p>`,
    row.context && `<p><span class="k">Contexto</span>${escape(row.context)}</p>`,
    row.notes && `<p><span class="k">Notas</span>${escape(row.notes)}</p>`,
  ]
    .filter(Boolean)
    .join('');
  return `
<li class="word">
  <details${extra ? '' : ' class="plain"'}>
    <summary>
      <div class="word-main">
        <span class="term">${escape(row.term)}</span>
        ${row.kind ? `<span class="kind">${escape(KIND_LABEL[row.kind] ?? row.kind)}</span>` : ''}
        <span class="meaning">${escape(row.translation ? `${row.translation} · ${row.meaning}` : row.meaning)}</span>
      </div>
      <div class="word-meta">
        <span class="pill pill-${status}"><span class="dot"></span>${STATUS_LABEL[status]}</span>
        ${next ? `<span class="next">${escape(next)}</span>` : ''}
        <span class="reps">${card.reps} repaso${card.reps === 1 ? '' : 's'}${card.lapses ? ` · ${card.lapses} fallo${card.lapses === 1 ? '' : 's'}` : ''}</span>
      </div>
    </summary>
    ${extra ? `<div class="word-extra">${extra}</div>` : ''}
  </details>
</li>`;
}

export function renderDashboard(
  data: Awaited<ReturnType<typeof dashboardData>>,
  filters: DashboardFilters,
  nonce: string,
): string {
  const { counts, now } = data;
  const active = counts.new + counts.learning + counts.review;
  const statusOptions = [
    ['', 'Todas'],
    ['due', 'Para repasar'],
    ['new', 'Nuevas'],
    ['learning', 'Aprendiendo'],
    ['review', 'Consolidadas'],
    ['suspended', 'Pausadas'],
  ]
    .map(([value, label]) => `<option value="${value}"${filters.status === value ? ' selected' : ''}>${label}</option>`)
    .join('');
  const segments = (
    [
      ['new', 'Nuevas', counts.new],
      ['learning', 'Aprendiendo', counts.learning],
      ['review', 'Consolidadas', counts.review],
    ] as const
  ).filter(([, , n]) => n > 0);
  const chartData = JSON.stringify({ now, reviews: data.reviews, upcoming: data.upcoming }).replace(/</g, '\\u003c');

  return `
<header class="top">
  <h1>Lacuna</h1>
  <form method="post" action="/logout"><button class="link">Cerrar sesión</button></form>
</header>

<section class="hero" aria-label="Resumen">
  <div class="hero-figure">
    <span class="hero-value">${counts.total.toLocaleString('es')}</span>
    <span class="hero-label">palabras y expresiones guardadas</span>
  </div>
  <div class="tiles">
    <div class="tile"><span class="tile-label">Para repasar ahora</span><span class="tile-value">${counts.due_now}</span></div>
    <div class="tile"><span class="tile-label">Repasos hoy</span><span class="tile-value" id="t-today">–</span></div>
    <div class="tile"><span class="tile-label">Acierto (30 días)</span><span class="tile-value" id="t-rate">–</span></div>
    <div class="tile"><span class="tile-label">Racha</span><span class="tile-value" id="t-streak">–</span></div>
  </div>
</section>

<section class="card">
  <h2>En qué punto están</h2>
  ${
    active
      ? `<div class="segbar" role="img" aria-label="${segments.map(([, label, n]) => `${label}: ${n}`).join(', ')}">
    ${segments
      .map(([key, label, n]) => {
        const share = Math.round((100 * n) / active);
        return `<div class="seg seg-${key}" style="flex-grow:${n}" tabindex="0" data-tip="${escape(label)}|${n} (${share}%)"><span class="seg-text">${share >= 12 ? `${share}%` : ''}</span></div>`;
      })
      .join('')}
  </div>
  <ul class="legend">
    ${segments
      .map(([key, label, n]) => `<li><span class="swatch seg-${key}"></span>${label} <strong>${n}</strong></li>`)
      .join('')}
    ${counts.suspended ? `<li class="muted">Pausadas <strong>${counts.suspended}</strong></li>` : ''}
  </ul>`
      : '<p class="empty">Aún no hay palabras. Aparecerán aquí cuando Claude las guarde durante tus conversaciones.</p>'
  }
</section>

<div class="grid2">
  <section class="card">
    <h2>Repasos por día</h2>
    <p class="sub">Últimos 30 días</p>
    <ul class="legend" aria-hidden="true">
      <li><span class="swatch s-ok"></span>Acertadas</li>
      <li><span class="swatch s-fail"></span>Falladas</li>
    </ul>
    <div class="chart" id="chart-reviews"></div>
    <details class="table-view"><summary>Ver como tabla</summary><div id="table-reviews"></div></details>
  </section>
  <section class="card">
    <h2>Próximos repasos</h2>
    <p class="sub">Palabras que tocan cada día, 14 días</p>
    <div class="chart" id="chart-upcoming"></div>
    <details class="table-view"><summary>Ver como tabla</summary><div id="table-upcoming"></div></details>
  </section>
</div>

${
  data.hardest.length
    ? `<section class="card">
  <h2>Las que más se te resisten</h2>
  <ol class="hardest">${data.hardest
    .map((h) => `<li><span>${escape(h.term)}</span><span class="muted">${h.forgotten} fallo${h.forgotten === 1 ? '' : 's'}</span></li>`)
    .join('')}</ol>
</section>`
    : ''
}

<section class="card" id="palabras">
  <h2>Palabras</h2>
  <form class="filters" method="get" action="/#palabras">
    <input type="search" name="q" value="${escape(filters.q)}" placeholder="Buscar en inglés o en español" aria-label="Buscar">
    <select name="status" aria-label="Estado">${statusOptions}</select>
    <button>Filtrar</button>
  </form>
  ${
    data.words.length
      ? `<ul class="words">${data.words.map((row) => wordItem(row, now)).join('')}</ul>
         ${data.words.length === 300 ? '<p class="sub">Se muestran las 300 más recientes. Usa la búsqueda para encontrar otras.</p>' : ''}`
      : `<p class="empty">${filters.q || filters.status ? 'Ninguna palabra coincide con el filtro.' : 'Todavía no hay palabras guardadas.'}</p>`
  }
</section>

<footer class="foot">Lacuna es software libre (AGPL-3.0) · <a href="https://github.com/yeikobu/lacuna">Código fuente</a></footer>

<div class="tooltip" id="tooltip" role="status" hidden></div>
<script nonce="${nonce}">const DATA = ${chartData};
${CLIENT_SCRIPT}</script>`;
}

// Runs in the browser. Buckets timestamps into local days and draws the two column charts.
const CLIENT_SCRIPT = String.raw`
(() => {
  const DAY = 86400000;
  const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const today = startOfDay(DATA.now);
  const dayKey = (t) => startOfDay(t);
  const fmtDay = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtShort = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });

  // Tiles
  const byDay = new Map();
  for (const { t, r } of DATA.reviews) {
    const k = dayKey(t);
    const e = byDay.get(k) || { ok: 0, fail: 0 };
    r > 1 ? e.ok++ : e.fail++;
    byDay.set(k, e);
  }
  const todayCount = byDay.get(today);
  document.getElementById('t-today').textContent = todayCount ? todayCount.ok + todayCount.fail : 0;
  const recent = DATA.reviews.filter((x) => x.t >= DATA.now - 30 * DAY);
  document.getElementById('t-rate').textContent = recent.length
    ? Math.round((100 * recent.filter((x) => x.r > 1).length) / recent.length) + ' %'
    : '–';
  // Streak: consecutive days with reviews, ending today (or yesterday if nothing yet today).
  let streak = 0;
  let d = byDay.has(today) ? today : startOfDay(today - DAY / 2);
  while (byDay.has(d)) { streak++; d = startOfDay(d - DAY / 2); }
  document.getElementById('t-streak').textContent = streak + (streak === 1 ? ' día' : ' días');

  // Series
  const reviewDays = [];
  for (let i = 29; i >= 0; i--) {
    const k = startOfDay(today - i * DAY + DAY / 2);
    const e = byDay.get(k) || { ok: 0, fail: 0 };
    reviewDays.push({ day: k, values: [e.ok, e.fail] });
  }
  const upcomingDays = [];
  for (let i = 0; i < 14; i++) upcomingDays.push({ day: startOfDay(today + i * DAY + DAY / 2), values: [0] });
  for (const t of DATA.upcoming) {
    const idx = Math.max(0, Math.round((dayKey(t) - today) / DAY)); // overdue counts as today
    if (idx < 14) upcomingDays[idx].values[0]++;
  }

  const tip = document.getElementById('tooltip');
  function showTip(target, rows) {
    tip.replaceChildren();
    for (const [value, label, cls] of rows) {
      const row = document.createElement('div');
      row.className = 'tip-row';
      if (cls) { const key = document.createElement('span'); key.className = 'tip-key ' + cls; row.append(key); }
      const v = document.createElement('strong'); v.textContent = value;
      const l = document.createElement('span'); l.textContent = label;
      row.append(v, l);
      tip.append(row);
    }
    tip.hidden = false;
    const box = target.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = box.left + box.width / 2 - tw / 2;
    x = Math.max(8, Math.min(x, window.innerWidth - tw - 8));
    let y = box.top - th - 8;
    if (y < 8) y = box.bottom + 8;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  const NS = 'http://www.w3.org/2000/svg';
  const el = (name, attrs) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  // Counts: the top tick and the midline must both be whole numbers.
  const niceMax = (m) => { if (m <= 4) return 4; const p = Math.pow(10, Math.floor(Math.log10(m))); for (const s of [1, 2, 4, 5, 6, 8, 10]) { const c = s * p; if (c >= m && c % 2 === 0) return c; } return 20 * p; };

  // Column chart; values are stacked bottom-up in series order. 4px rounded top on the topmost
  // segment only, square at the baseline, 2px surface gap between stacked segments.
  // labelEvery > 0 counts from the first day, < 0 from the last one, so the anchored end is always labelled.
  function columns(container, days, series, labelEvery, tipRows) {
    const W = 560, H = 200, L = 28, R = 4, T = 8, B = 22;
    const plotW = W - L - R, plotH = H - T - B;
    const max = niceMax(Math.max(1, ...days.map((d) => d.values.reduce((a, b) => a + b, 0))));
    const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'cols', role: 'img' });
    const ticks = [0, max / 2, max];
    for (const v of ticks) {
      const y = T + plotH - (v / max) * plotH;
      svg.append(el('line', { x1: L, x2: W - R, y1: y, y2: y, class: v === 0 ? 'axis' : 'grid' }));
      const t = el('text', { x: L - 6, y: y + 4, class: 'tick', 'text-anchor': 'end' });
      t.textContent = v;
      svg.append(t);
    }
    const band = plotW / days.length;
    const bw = Math.min(24, band * 0.62);
    days.forEach((d, i) => {
      const x = L + i * band + (band - bw) / 2;
      let y0 = T + plotH;
      const total = d.values.reduce((a, b) => a + b, 0);
      const parts = d.values.map((v, s) => [v, s]).filter(([v]) => v > 0);
      parts.forEach(([v, s], j) => {
        const h = (v / max) * plotH;
        const top = j === parts.length - 1;
        const gap = j > 0 ? 2 : 0;
        const y = y0 - h;
        const hh = Math.max(0, h - gap);
        const r = top ? Math.min(4, hh, bw / 2) : 0;
        const path = 'M' + x + ',' + (y + r) + (r ? ' a' + r + ',' + r + ' 0 0 1 ' + r + ',' + -r + ' h' + (bw - 2 * r) + ' a' + r + ',' + r + ' 0 0 1 ' + r + ',' + r : ' h' + bw) + ' V' + (y0 - gap) + ' H' + x + ' Z';
        svg.append(el('path', { d: path, class: 'bar ' + series[s].cls }));
        y0 = y;
      });
      const fromAnchor = labelEvery > 0 ? i : days.length - 1 - i;
      if (fromAnchor % Math.abs(labelEvery) === 0) {
        const t = el('text', { x: x + bw / 2, y: H - 6, class: 'tick', 'text-anchor': 'middle' });
        t.textContent = fmtShort.format(d.day);
        svg.append(t);
      }
      const hit = el('rect', { x: L + i * band, y: T, width: band, height: plotH, class: 'hit', tabindex: 0 });
      hit.setAttribute('aria-label', fmtDay.format(d.day) + ': ' + tipRows(d).map((r) => r[0] + ' ' + r[1]).join(', '));
      const title = fmtDay.format(d.day);
      const show = () => { hit.classList.add('on'); showTip(hit, [[title[0].toUpperCase() + title.slice(1), '', null], ...tipRows(d)]); };
      const hide = () => { hit.classList.remove('on'); hideTip(); };
      hit.addEventListener('pointerenter', show); hit.addEventListener('pointerleave', hide);
      hit.addEventListener('focus', show); hit.addEventListener('blur', hide);
      svg.insertBefore(hit, svg.firstChild);
    });
    container.replaceChildren(svg);
  }

  function table(container, head, rows) {
    const t = document.createElement('table');
    const tr = document.createElement('tr');
    for (const h of head) { const th = document.createElement('th'); th.textContent = h; tr.append(th); }
    t.append(tr);
    for (const r of rows) {
      const row = document.createElement('tr');
      for (const c of r) { const td = document.createElement('td'); td.textContent = c; row.append(td); }
      t.append(row);
    }
    container.replaceChildren(t);
  }

  columns(document.getElementById('chart-reviews'), reviewDays,
    [{ cls: 's-ok' }, { cls: 's-fail' }], -7,
    (d) => [[d.values[0], 'acertadas', 's-ok'], [d.values[1], 'falladas', 's-fail']]);
  table(document.getElementById('table-reviews'), ['Día', 'Acertadas', 'Falladas'],
    reviewDays.slice().reverse().map((d) => [fmtDay.format(d.day), d.values[0], d.values[1]]));

  columns(document.getElementById('chart-upcoming'), upcomingDays, [{ cls: 's-ok' }], 3,
    (d) => [[d.values[0], d.values[0] === 1 ? 'palabra' : 'palabras', null]]);
  table(document.getElementById('table-upcoming'), ['Día', 'Palabras'],
    upcomingDays.map((d, i) => [i === 0 ? 'Hoy (incluye atrasadas)' : fmtDay.format(d.day), d.values[0]]));

  // Segmented bar tooltips
  for (const seg of document.querySelectorAll('.seg')) {
    const [label, value] = seg.dataset.tip.split('|');
    const show = () => showTip(seg, [[value, label, null]]);
    seg.addEventListener('pointerenter', show); seg.addEventListener('focus', show);
    seg.addEventListener('pointerleave', hideTip); seg.addEventListener('blur', hideTip);
  }
})();
`;
