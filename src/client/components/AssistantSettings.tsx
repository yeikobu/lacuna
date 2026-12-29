import { useEffect, useRef, useState } from 'react';
import { LEVELS, NEW_PER_DAY, type Level, type NativeLanguage, type SettingsInput, type UserSettings } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { useT } from '../i18n';
import { guessNativeLanguage, useNativeLanguages } from './SettingsForm';

/** Pressing + five times is one change, not five. */
const SETTLE_MS = 500;

interface Props {
  settings: UserSettings;
  onSaved: (settings: UserSettings) => void;
  onUnauthorized: () => void;
}

/** How the assistant talks to the learner (Ajustes): each change saves itself and says so. */
export function AssistantSettings({ settings, onSaved, onUnauthorized }: Props) {
  const t = useT();
  const languages = useNativeLanguages();
  const [input, setInput] = useState<SettingsInput>({
    nativeLanguage: settings.nativeLanguage ?? guessNativeLanguage(),
    level: settings.level ?? 'intermediate',
    newPerDay: settings.newPerDay,
  });
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const timer = useRef(0);
  const latest = useRef(0);
  /** A change still waiting to be sent when the page is left. */
  const pending = useRef<(() => void) | null>(null);

  const save = async (next: SettingsInput) => {
    pending.current = null;
    const mine = ++latest.current;
    try {
      const saved = await api.saveSettings(next);
      onSaved(saved);
      // Only the last change speaks: an earlier answer arriving late says nothing.
      if (mine === latest.current) setState('saved');
    } catch (error) {
      if (error instanceof UnauthorizedError) onUnauthorized();
      else if (mine === latest.current) setState('failed');
    }
  };
  const change = (patch: Partial<SettingsInput>) => {
    const next = { ...input, ...patch };
    setInput(next);
    setState('saving');
    clearTimeout(timer.current);
    pending.current = () => void save(next);
    timer.current = window.setTimeout(() => pending.current?.(), SETTLE_MS);
  };
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      pending.current?.();
    },
    [],
  );

  const { min, max } = NEW_PER_DAY;
  return (
    <section className="card rows">
      <div className="row inline">
        <label htmlFor="native">
          <h2>{t.form.native}</h2>
          <p className="sub">{t.form.nativeHint}</p>
        </label>
        <select id="native" value={input.nativeLanguage} onChange={(e) => change({ nativeLanguage: e.target.value as NativeLanguage })}>
          {languages.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
      <div className="row level-row" role="group" aria-labelledby="level-name">
        <h2 id="level-name">{t.form.level}</h2>
        <div className="segmented">
          {LEVELS.map((level: Level) => (
            <button key={level} type="button" aria-pressed={input.level === level} onClick={() => change({ level })}>
              {t.form.levels[level].title}
            </button>
          ))}
        </div>
        <p className="sub">{t.form.levels[input.level].hint}</p>
      </div>
      <div className="row inline" role="group" aria-labelledby="new-per-day">
        <div>
          <h2 id="new-per-day">{t.form.newPerDayTitle}</h2>
          <p className="sub">{t.form.newPerDayHint}</p>
        </div>
        <div className="stepper">
          <button type="button" className="secondary" aria-label={t.form.fewer} disabled={input.newPerDay <= min} onClick={() => change({ newPerDay: input.newPerDay - 1 })}>
            −
          </button>
          <output aria-label={t.form.newPerDayValue(input.newPerDay)}>{t.number(input.newPerDay)}</output>
          <button type="button" className="secondary" aria-label={t.form.more} disabled={input.newPerDay >= max} onClick={() => change({ newPerDay: input.newPerDay + 1 })}>
            +
          </button>
        </div>
      </div>
      <p className={`autosave${state === 'failed' ? ' notice' : ''}`} role="status">
        {state === 'saved' ? t.settings.saved : state === 'failed' ? t.form.failed : t.settings.autosave}
      </p>
    </section>
  );
}
