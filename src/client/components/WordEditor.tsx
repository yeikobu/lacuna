import { useState, type FormEvent } from 'react';
import type { WordEdit, WordView } from '../../shared/types';
import { api, RequestError, UnauthorizedError } from '../api';
import { useT } from '../i18n';

const TEXT_FIELDS = [
  { key: 'term', rows: 0, max: 120, required: true },
  { key: 'meaning', rows: 2, max: 500, required: true },
  { key: 'translation', rows: 0, max: 300, required: false },
  { key: 'example', rows: 2, max: 500, required: false },
  { key: 'context', rows: 2, max: 500, required: false },
  { key: 'notes', rows: 2, max: 500, required: false },
] as const;

type TextKey = (typeof TEXT_FIELDS)[number]['key'];

interface Props {
  word: WordView;
  onSaved: (word: WordView) => void;
  onCancel: () => void;
  onUnauthorized: () => void;
}

/** Edit a saved word (task 4.5): only the fields that changed are sent. */
export function WordEditor({ word, onSaved, onCancel, onUnauthorized }: Props) {
  const t = useT();
  const [values, setValues] = useState<Record<TextKey, string>>({
    term: word.term,
    meaning: word.meaning,
    translation: word.translation ?? '',
    example: word.example ?? '',
    context: word.context ?? '',
    notes: word.notes ?? '',
  });
  const [kind, setKind] = useState(word.kind ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const patch: WordEdit = {};
    for (const { key } of TEXT_FIELDS) {
      const before = (word[key] ?? '').trim();
      if (values[key].trim() !== before) patch[key] = values[key].trim();
    }
    if (kind !== (word.kind ?? '')) patch.kind = kind;
    if (Object.keys(patch).length === 0) return onCancel();

    setBusy(true);
    setError('');
    try {
      onSaved(await api.updateWord(word.id, patch));
    } catch (err) {
      if (err instanceof UnauthorizedError) onUnauthorized();
      else if (err instanceof RequestError && err.code === 'duplicate_term') setError(t.editor.duplicate);
      else if (err instanceof RequestError && err.status === 404) setError(t.editor.gone);
      else setError(t.editor.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="settings word-editor" onSubmit={submit}>
      {TEXT_FIELDS.map(({ key, rows, max, required }) => (
        <label key={key} className="field">
          <span className="field-label">{t.editor.fields[key].label}</span>
          <span className="field-hint">{t.editor.fields[key].hint}</span>
          {rows ? (
            <textarea
              rows={rows}
              maxLength={max}
              required={required}
              value={values[key]}
              onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
            />
          ) : (
            <input
              maxLength={max}
              required={required}
              value={values[key]}
              onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
            />
          )}
        </label>
      ))}
      <label className="field">
        <span className="field-label">{t.editor.kind}</span>
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">{t.editor.noKind}</option>
          {Object.entries(t.words.kinds).map(([value, label]) => (
            <option key={value} value={value}>
              {label.charAt(0).toUpperCase() + label.slice(1)}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="settings-actions">
        <button disabled={busy}>{busy ? t.common.saving : t.common.saveChanges}</button>
        <button type="button" className="link" onClick={onCancel}>
          {t.common.cancel}
        </button>
      </div>
    </form>
  );
}
