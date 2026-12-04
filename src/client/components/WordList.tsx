import { useEffect, useState } from 'react';
import type { WordFilter, WordView, WordsResponse } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { plural, relative } from '../lib/days';

const FILTERS: [WordFilter, string][] = [
  ['', 'Todas'],
  ['due', 'Para repasar'],
  ['new', 'Nuevas'],
  ['learning', 'Aprendiendo'],
  ['review', 'Consolidadas'],
  ['suspended', 'Pausadas'],
];

const STATUS_LABEL: Record<WordView['status'], string> = {
  new: 'Nueva',
  learning: 'Aprendiendo',
  review: 'Consolidada',
  suspended: 'Pausada',
};

const KIND_LABEL: Record<string, string> = {
  word: 'palabra',
  phrasal_verb: 'phrasal verb',
  collocation: 'colocación',
  idiom: 'expresión idiomática',
  expression: 'expresión',
  grammar: 'gramática',
};

export function WordList({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<WordFilter>('');
  const [data, setData] = useState<WordsResponse | null>(null);
  const [failed, setFailed] = useState(false);

  // Search as you type, 250 ms after the last keystroke; the previous list stays while loading.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setData(await api.words(q.trim(), filter, controller.signal));
        setFailed(false);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof UnauthorizedError) onUnauthorized();
        else setFailed(true);
      }
    }, q ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, filter, onUnauthorized]);

  return (
    <section className="card" id="palabras">
      <h2>Palabras</h2>
      <div className="filters">
        <input
          type="search"
          placeholder="Buscar en inglés o en español"
          aria-label="Buscar"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select aria-label="Estado" value={filter} onChange={(e) => setFilter(e.target.value as WordFilter)}>
          {FILTERS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {failed && <p className="notice">No se pudo cargar la lista.</p>}
      {data &&
        (data.words.length ? (
          <>
            <ul className="words">
              {data.words.map((w) => (
                <WordItem key={w.id} word={w} now={data.now} />
              ))}
            </ul>
            {data.truncated && <p className="sub">Se muestran las 300 más recientes. Usa la búsqueda para encontrar otras.</p>}
          </>
        ) : (
          <p className="empty">{q || filter ? 'Ninguna palabra coincide con el filtro.' : 'Todavía no hay palabras guardadas.'}</p>
        ))}
    </section>
  );
}

function WordItem({ word: w, now }: { word: WordView; now: number }) {
  const next = w.status === 'new' ? 'Sin practicar' : w.status === 'suspended' ? '' : `Repaso ${relative(now, w.dueAt)}`;
  const extra = [
    ['Ejemplo', w.example],
    ['Contexto', w.context],
    ['Notas', w.notes],
  ].filter((pair): pair is [string, string] => Boolean(pair[1]));
  return (
    <li className="word">
      <details className={extra.length ? undefined : 'plain'} onClick={extra.length ? undefined : (e) => e.preventDefault()}>
        <summary>
          <div className="word-main">
            <span className="term">{w.term}</span>
            {w.kind && <span className="kind">{KIND_LABEL[w.kind] ?? w.kind}</span>}
            <span className="meaning">{w.translation ? `${w.translation} · ${w.meaning}` : w.meaning}</span>
          </div>
          <div className="word-meta">
            <span className={`pill pill-${w.status}`}>
              <span className="dot" />
              {STATUS_LABEL[w.status]}
            </span>
            {next && <span className="next">{next}</span>}
            <span className="reps">
              {plural(w.reps, 'repaso', 'repasos')}
              {w.lapses > 0 && ` · ${plural(w.lapses, 'fallo', 'fallos')}`}
            </span>
          </div>
        </summary>
        {extra.length > 0 && (
          <div className="word-extra">
            {extra.map(([k, v]) => (
              <p key={k}>
                <span className="k">{k}</span>
                {v}
              </p>
            ))}
          </div>
        )}
      </details>
    </li>
  );
}
