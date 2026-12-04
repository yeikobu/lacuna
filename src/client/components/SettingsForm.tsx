import { useMemo, useState, type FormEvent } from 'react';
import {
  LEVELS,
  NATIVE_LANGUAGES,
  NEW_PER_DAY,
  type Level,
  type NativeLanguage,
  type UserSettings,
} from '../../shared/types';
import { api, UnauthorizedError } from '../api';

const LEVEL_TEXT: Record<Level, { title: string; hint: string }> = {
  beginner: { title: 'Principiante', hint: 'A1–A2 · Entiendo frases sencillas, pero me cuesta mantener una conversación.' },
  intermediate: { title: 'Intermedio', hint: 'B1–B2 · Me defiendo hablando, pero me faltan palabras.' },
  advanced: { title: 'Avanzado', hint: 'C1–C2 · Hablo con soltura y quiero pulir matices y expresiones.' },
};

/** The browser's language, when it is one of ours; otherwise Spanish. */
function guessNativeLanguage(): NativeLanguage {
  const code = (navigator.language || 'es').split('-')[0]!.toLowerCase();
  return (NATIVE_LANGUAGES as readonly string[]).includes(code) ? (code as NativeLanguage) : 'es';
}

interface Props {
  initial: UserSettings;
  submitLabel: string;
  onSaved: (settings: UserSettings) => void;
  onCancel?: () => void;
  onUnauthorized: () => void;
}

export function SettingsForm({ initial, submitLabel, onSaved, onCancel, onUnauthorized }: Props) {
  const [nativeLanguage, setNativeLanguage] = useState<NativeLanguage>(initial.nativeLanguage ?? guessNativeLanguage());
  const [level, setLevel] = useState<Level>(initial.level ?? 'intermediate');
  const [newPerDay, setNewPerDay] = useState(initial.newPerDay);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Language names in Spanish, sorted the way a Spanish speaker reads them.
  const languages = useMemo(() => {
    const names = new Intl.DisplayNames(['es'], { type: 'language' });
    return NATIVE_LANGUAGES.map((code) => {
      const name = names.of(code) ?? code;
      return { code, name: name.charAt(0).toUpperCase() + name.slice(1) };
    }).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSaved(await api.saveSettings({ nativeLanguage, level, newPerDay }));
    } catch (err) {
      if (err instanceof UnauthorizedError) onUnauthorized();
      else setError('No se pudieron guardar los ajustes. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="settings" onSubmit={submit}>
      <label className="field">
        <span className="field-label">Tu idioma nativo</span>
        <span className="field-hint">Claude te dará traducciones y explicaciones en este idioma.</span>
        <select value={nativeLanguage} onChange={(e) => setNativeLanguage(e.target.value as NativeLanguage)}>
          {languages.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="field">
        <legend className="field-label">Tu nivel de inglés</legend>
        <div className="choices">
          {LEVELS.map((value) => (
            <label key={value} className={`choice${level === value ? ' selected' : ''}`}>
              <input type="radio" name="level" value={value} checked={level === value} onChange={() => setLevel(value)} />
              <span className="choice-title">{LEVEL_TEXT[value].title}</span>
              <span className="choice-hint">{LEVEL_TEXT[value].hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span className="field-label">
          Palabras nuevas al día: <strong>{newPerDay}</strong>
        </span>
        <span className="field-hint">
          Claude anota todas las palabras que te falten; esto solo limita cuántas empieza a practicar contigo cada día.
        </span>
        <input
          type="range"
          min={NEW_PER_DAY.min}
          max={NEW_PER_DAY.max}
          value={newPerDay}
          onChange={(e) => setNewPerDay(Number(e.target.value))}
          aria-valuetext={`${newPerDay} palabras nuevas al día`}
        />
      </label>

      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="settings-actions">
        <button disabled={busy}>{busy ? 'Guardando…' : submitLabel}</button>
        {onCancel && (
          <button type="button" className="link" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
