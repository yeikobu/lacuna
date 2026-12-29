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
import { useT } from '../i18n';

/** The browser's language, when it is one of ours; otherwise Spanish. */
export function guessNativeLanguage(): NativeLanguage {
  const code = (navigator.language || 'es').split('-')[0]!.toLowerCase();
  return (NATIVE_LANGUAGES as readonly string[]).includes(code) ? (code as NativeLanguage) : 'es';
}

export function useNativeLanguages() {
  const t = useT();
  // Language names in the interface language, sorted the way its readers expect.
  return useMemo(() => {
    const names = new Intl.DisplayNames([t.locale], { type: 'language' });
    return NATIVE_LANGUAGES.map((code) => {
      const name = names.of(code) ?? code;
      return { code, name: name.charAt(0).toUpperCase() + name.slice(1) };
    }).sort((a, b) => a.name.localeCompare(b.name, t.locale));
  }, [t.locale]);
}

interface Props {
  initial: UserSettings;
  submitLabel: string;
  onSaved: (settings: UserSettings) => void;
  onCancel?: () => void;
  onUnauthorized: () => void;
}

/** The three questions of the welcome page. In Ajustes each saves itself (AssistantSettings). */
export function SettingsForm({ initial, submitLabel, onSaved, onCancel, onUnauthorized }: Props) {
  const t = useT();
  const [nativeLanguage, setNativeLanguage] = useState<NativeLanguage>(initial.nativeLanguage ?? guessNativeLanguage());
  const [level, setLevel] = useState<Level>(initial.level ?? 'intermediate');
  const [newPerDay, setNewPerDay] = useState(initial.newPerDay);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const languages = useNativeLanguages();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSaved(await api.saveSettings({ nativeLanguage, level, newPerDay }));
    } catch (err) {
      if (err instanceof UnauthorizedError) onUnauthorized();
      else setError(t.form.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="settings" onSubmit={submit}>
      <label className="field">
        <span className="field-label">{t.form.native}</span>
        <span className="field-hint">{t.form.nativeHint}</span>
        <select value={nativeLanguage} onChange={(e) => setNativeLanguage(e.target.value as NativeLanguage)}>
          {languages.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="field">
        <legend className="field-label">{t.form.level}</legend>
        <div className="choices">
          {LEVELS.map((value) => (
            <label key={value} className={`choice${level === value ? ' selected' : ''}`}>
              <input type="radio" name="level" value={value} checked={level === value} onChange={() => setLevel(value)} />
              <span className="choice-title">{t.form.levels[value].title}</span>
              <span className="choice-hint">{t.form.levels[value].hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span className="field-label">{t.form.newPerDay(newPerDay)}</span>
        <span className="field-hint">{t.form.newPerDayHint}</span>
        <input
          type="range"
          min={NEW_PER_DAY.min}
          max={NEW_PER_DAY.max}
          value={newPerDay}
          onChange={(e) => setNewPerDay(Number(e.target.value))}
          aria-valuetext={t.form.newPerDayValue(newPerDay)}
        />
      </label>

      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="settings-actions">
        <button disabled={busy}>{busy ? t.common.saving : submitLabel}</button>
        {onCancel && (
          <button type="button" className="link" onClick={onCancel}>
            {t.common.cancel}
          </button>
        )}
      </div>
    </form>
  );
}
