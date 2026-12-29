import { useEffect, useState } from 'react';
import type { StatsResponse, WordFilter, WordView, WordsResponse } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { useT } from '../i18n';
import { Modal } from './Modal';
import { PageHead } from './PageHead';
import { RowsSkeleton } from './Skeleton';
import { WordEditor } from './WordEditor';

const FILTERS: WordFilter[] = ['', 'due', 'new', 'learning', 'review', 'suspended'];

interface Props {
  /** How many words each filter has. */
  counts: StatsResponse['counts'];
  onUnauthorized: () => void;
  /** A word was edited, paused or deleted: the totals and charts above need a reload. */
  onChanged: () => void;
}

/** Starts on the filter in the address (?estado=due from Inicio), if it is one of the list's. */
function filterFromAddress(): WordFilter {
  const value = new URLSearchParams(window.location.search).get('estado') ?? '';
  return FILTERS.some((f) => f === value) ? (value as WordFilter) : '';
}

const COUNT_OF: Record<WordFilter, keyof StatsResponse['counts']> = {
  '': 'total',
  due: 'due_now',
  new: 'new',
  learning: 'learning',
  review: 'review',
  suspended: 'suspended',
};

const isDue = (word: WordView, now: number) => word.status !== 'new' && word.status !== 'suspended' && word.dueAt <= now;

/** Palabras: search, filter, edit, pause and delete the saved words; those due today come first. */
export function WordList({ counts, onUnauthorized, onChanged }: Props) {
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

  // Looking at everything, what is due today goes first; a search or a filter is already an order of its own.
  const due = data && !q && !filter ? data.words.filter((w) => isDue(w, data.now)) : [];
  const groups: { title?: string; due?: boolean; words: WordView[] }[] = due.length
    ? [
        { title: t.home.dueList, due: true, words: due },
        { title: t.words.others, words: data!.words.filter((w) => !due.includes(w)) },
      ].filter((group) => group.words.length > 0)
    : [{ words: data?.words ?? [] }];

  return (
    <>
      <PageHead title={t.routes.palabras} />
      <input
        className="word-search"
        type="search"
        placeholder={t.words.searchPlaceholder}
        aria-label={t.words.search}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="word-filters" role="group" aria-label={t.words.statusFilter}>
        {FILTERS.filter((value) => value === '' || value === filter || counts[COUNT_OF[value]] > 0).map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
            {t.words.filters[value]} <span>{t.number(counts[COUNT_OF[value]])}</span>
          </button>
        ))}
      </div>
      {failed && <p className="notice">{t.words.loadFailed}</p>}
      {!data && !failed && <RowsSkeleton />}
      {data &&
        (data.words.length ? (
          <>
            {groups.map(({ title, due, words }) => (
              <section key={title ?? 'all'} aria-label={title}>
                {title && (
                  <h2 className="word-group">
                    {due && <span className="piece" aria-hidden="true" />}
                    {title}
                  </h2>
                )}
                <ul className="card words">
                  {words.map((w) => (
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
              </section>
            ))}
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
    [t.words.meaning, w.translation ? w.meaning : null],
    [t.words.example, w.example],
    [t.words.context, w.context],
    [t.words.notes, w.notes],
  ].filter((pair): pair is [string, string] => Boolean(pair[1]));
  return (
    <li className="word">
      <details>
        <summary>
          <span className="word-main">
            <span className="term">{w.term}</span>
            <span className="meaning">{w.translation ?? w.meaning}</span>
          </span>
          <span className={`pill pill-${w.status}`}>
            <span className="dot" />
            {t.words.status[w.status]}
          </span>
          <span className="chevron" aria-hidden="true" />
        </summary>
        <div className="word-extra">
          {extra.map(([k, v]) => (
            <p key={k}>
              <span className="k">{k}</span>
              {v}
            </p>
          ))}
          <p className="word-facts">
            {[
              w.kind && (t.words.kinds[w.kind] ?? w.kind),
              next,
              w.reps > 0 && t.words.reps(w.reps),
              w.lapses > 0 && t.words.lapses(w.lapses),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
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
