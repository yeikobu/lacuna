import { useEffect, useState } from 'react';
import type { WordFilter, WordView, WordsResponse } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { useT } from '../i18n';
import { Modal } from './Modal';
import { PageHead } from './PageHead';
import { WordEditor } from './WordEditor';

const FILTERS: WordFilter[] = ['', 'due', 'new', 'learning', 'review', 'suspended'];

interface Props {
  onUnauthorized: () => void;
  /** A word was edited, paused or deleted: the totals and charts above need a reload. */
  onChanged: () => void;
}

/** Starts on the filter in the address (?estado=due from Inicio), if it is one of the list's. */
function filterFromAddress(): WordFilter {
  const value = new URLSearchParams(window.location.search).get('estado') ?? '';
  return FILTERS.some((f) => f === value) ? (value as WordFilter) : '';
}

/** Palabras: search, filter, edit, pause, delete and export the saved words. */
export function WordList({ onUnauthorized, onChanged }: Props) {
  const t = useT();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<WordFilter>(filterFromAddress);
  const [data, setData] = useState<WordsResponse | null>(null);
  const [failed, setFailed] = useState(false);
  // The window shows its word while it plays its exit, so the word outlives the open flag.
  const [dialog, setDialog] = useState<{ kind: 'edit' | 'delete'; word: WordView } | null>(null);
  const [windowOpen, setWindowOpen] = useState(false);
  const [rowError, setRowError] = useState<{ id: number; text: string } | null>(null);

  const open = (kind: 'edit' | 'delete', word: WordView) => {
    setDialog({ kind, word });
    setWindowOpen(true);
  };
  const replace = (word: WordView) =>
    setData((d) => (d ? { ...d, words: d.words.map((w) => (w.id === word.id ? word : w)) } : d));
  const remove = (id: number) => setData((d) => (d ? { ...d, words: d.words.filter((w) => w.id !== id) } : d));

  const togglePause = async (word: WordView) => {
    setRowError(null);
    try {
      replace(await api.updateWord(word.id, { suspended: word.status !== 'suspended' }));
      onChanged();
    } catch (err) {
      if (err instanceof UnauthorizedError) onUnauthorized();
      else setRowError({ id: word.id, text: t.words.changeFailed });
    }
  };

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
    <>
      <PageHead title={t.routes.palabras} sub={t.words.sub}>
        <a className="button-secondary" href={api.csvUrl()} download>
          {t.words.csv}
        </a>
      </PageHead>
    <section className="card">
      <div className="filters">
        <input
          type="search"
          placeholder={t.words.searchPlaceholder}
          aria-label={t.words.search}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select aria-label={t.words.statusFilter} value={filter} onChange={(e) => setFilter(e.target.value as WordFilter)}>
          {FILTERS.map((value) => (
            <option key={value} value={value}>
              {t.words.filters[value]}
            </option>
          ))}
        </select>
      </div>
      {failed && <p className="notice">{t.words.loadFailed}</p>}
      {data &&
        (data.words.length ? (
          <>
            <ul className="words">
              {data.words.map((w) => (
                <WordItem
                  key={w.id}
                  word={w}
                  now={data.now}
                  error={rowError?.id === w.id ? rowError.text : ''}
                  onEdit={() => open('edit', w)}
                  onTogglePause={() => void togglePause(w)}
                  onDelete={() => open('delete', w)}
                />
              ))}
            </ul>
            {data.truncated && <p className="sub">{t.words.truncated}</p>}
          </>
        ) : (
          <p className="empty">{q || filter ? t.words.noMatch : t.words.empty}</p>
        ))}

      <Modal open={windowOpen && dialog?.kind === 'edit'} title={t.words.editTitle} onClose={() => setWindowOpen(false)}>
        {dialog?.kind === 'edit' && (
          <WordEditor
            key={dialog.word.id}
            word={dialog.word}
            onSaved={(word) => {
              replace(word);
              setWindowOpen(false);
              onChanged();
            }}
            onCancel={() => setWindowOpen(false)}
            onUnauthorized={onUnauthorized}
          />
        )}
      </Modal>

      <Modal small open={windowOpen && dialog?.kind === 'delete'} title={t.words.deleteTitle} onClose={() => setWindowOpen(false)}>
        {dialog?.kind === 'delete' && (
          <DeleteConfirm
            word={dialog.word}
            onDeleted={() => {
              remove(dialog.word.id);
              setWindowOpen(false);
              onChanged();
            }}
            onCancel={() => setWindowOpen(false)}
            onUnauthorized={onUnauthorized}
          />
        )}
      </Modal>
    </section>
    </>
  );
}

function DeleteConfirm(props: { word: WordView; onDeleted: () => void; onCancel: () => void; onUnauthorized: () => void }) {
  const { word, onDeleted, onCancel, onUnauthorized } = props;
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await api.deleteWord(word.id);
      onDeleted();
    } catch (err) {
      if (err instanceof UnauthorizedError) onUnauthorized();
      else setError(t.words.deleteFailed);
      setBusy(false);
    }
  };
  return (
    <div className="confirm">
      <p>{t.words.deleteText(word.term, word.reps)}</p>
      <p className="sub">{t.words.deleteHint}</p>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="settings-actions">
        <button className="danger" disabled={busy} onClick={() => void confirm()}>
          {busy ? t.words.deleting : t.words.deleteWord}
        </button>
        {/* Focus starts on the safe choice: Enter must never delete. */}
        <button type="button" className="link" onClick={onCancel} autoFocus>
          {t.common.cancel}
        </button>
      </div>
    </div>
  );
}

interface ItemProps {
  word: WordView;
  now: number;
  error: string;
  onEdit: () => void;
  onTogglePause: () => void;
  onDelete: () => void;
}

function WordItem({ word: w, now, error, onEdit, onTogglePause, onDelete }: ItemProps) {
  const t = useT();
  const next = w.status === 'new' ? t.words.unpractised : w.status === 'suspended' ? '' : t.words.reviewWhen(t.relative(now, w.dueAt));
  const extra = [
    [t.words.example, w.example],
    [t.words.context, w.context],
    [t.words.notes, w.notes],
  ].filter((pair): pair is [string, string] => Boolean(pair[1]));
  return (
    <li className="word">
      <details>
        <summary>
          <div className="word-main">
            <span className="term">{w.term}</span>
            {w.kind && <span className="kind">{t.words.kinds[w.kind] ?? w.kind}</span>}
            <span className="meaning">{w.translation ? `${w.translation} · ${w.meaning}` : w.meaning}</span>
          </div>
          <div className="word-meta">
            <span className={`pill pill-${w.status}`}>
              <span className="dot" />
              {t.words.status[w.status]}
            </span>
            {next && <span className="next">{next}</span>}
            <span className="reps">
              {t.words.reps(w.reps)}
              {w.lapses > 0 && ` · ${t.words.lapses(w.lapses)}`}
            </span>
          </div>
        </summary>
        <div className="word-extra">
          {extra.map(([k, v]) => (
            <p key={k}>
              <span className="k">{k}</span>
              {v}
            </p>
          ))}
          <div className="word-actions">
            <button type="button" className="secondary" onClick={onEdit}>
              {t.words.edit}
            </button>
            <button type="button" className="secondary" onClick={onTogglePause}>
              {w.status === 'suspended' ? t.words.resume : t.words.pause}
            </button>
            <button type="button" className="link danger-link" onClick={onDelete}>
              {t.words.delete}
            </button>
          </div>
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
        </div>
      </details>
    </li>
  );
}
