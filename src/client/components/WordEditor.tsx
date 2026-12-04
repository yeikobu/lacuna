import { useState, type FormEvent } from 'react';
import type { WordEdit, WordView } from '../../shared/types';
import { api, RequestError, UnauthorizedError } from '../api';
import { KIND_LABEL } from './WordList';

const TEXT_FIELDS = [
  { key: 'term', label: 'Término', hint: 'La palabra o expresión en inglés.', rows: 0, max: 120, required: true },
  { key: 'meaning', label: 'Significado', hint: 'Una definición corta, en inglés sencillo.', rows: 2, max: 500, required: true },
  { key: 'translation', label: 'Traducción', hint: 'En tu idioma.', rows: 0, max: 300, required: false },
  { key: 'example', label: 'Ejemplo', hint: 'Una frase natural que la use.', rows: 2, max: 500, required: false },
  { key: 'context', label: 'Contexto', hint: 'Lo que querías decir cuando te faltó.', rows: 2, max: 500, required: false },
  { key: 'notes', label: 'Notas', hint: 'Pronunciación, registro, falsos amigos…', rows: 2, max: 500, required: false },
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
      else if (err instanceof RequestError && err.code === 'duplicate_term') setError('Ya tienes guardada esa palabra.');
      else if (err instanceof RequestError && err.status === 404) setError('Esta palabra ya no existe: puede que la hayas borrado.');
      else setError('No se pudieron guardar los cambios. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="settings word-editor" onSubmit={submit}>
      {TEXT_FIELDS.map(({ key, label, hint, rows, max, required }) => (
        <label key={key} className="field">
          <span className="field-label">{label}</span>
          <span className="field-hint">{hint}</span>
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
        <span className="field-label">Tipo</span>
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Sin tipo</option>
          {Object.entries(KIND_LABEL).map(([value, label]) => (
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
        <button disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        <button type="button" className="link" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
