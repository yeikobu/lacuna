import { useEffect, useState } from 'react';
import type { MeResponse, UserSettings } from '../../shared/types';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { PageHead } from '../components/PageHead';
import { SettingsForm } from '../components/SettingsForm';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { useT } from '../i18n';
import { Link } from '../lib/router';

interface Props {
  me: MeResponse;
  onSaved: (settings: UserSettings) => void;
  onUnauthorized: () => void;
  onLogout: () => void;
}

/** Ajustes: how Claude adapts to you, the connection, your data and your session. */
export function SettingsPage({ me, onSaved, onUnauthorized, onLogout }: Props) {
  const t = useT();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [saved]);

  return (
    <>
      <PageHead title={t.routes.ajustes} />

      <section className="card">
        <h2>{t.settings.claudeTitle}</h2>
        <p className="sub">{t.settings.claudeSub}</p>
        <SettingsForm
          initial={me.settings}
          submitLabel={t.common.saveChanges}
          onSaved={(settings) => {
            onSaved(settings);
            setSaved(true);
          }}
          onUnauthorized={onUnauthorized}
        />
        <p className="saved" role="status">
          {saved ? t.settings.saved : ''}
        </p>
      </section>

      <section className="card rows">
        <div className="row">
          <div>
            <h2>{t.settings.claude}</h2>
            <p className="sub">{me.claude.connected ? t.settings.connected : t.settings.notConnected}</p>
          </div>
          <Link to="conectar" className="button-secondary">
            {me.claude.connected ? t.settings.seeGuide : t.settings.connect}
          </Link>
        </div>
        <div className="row">
          <div>
            <h2>{t.settings.language}</h2>
            <p className="sub">{t.settings.languageSub}</p>
          </div>
          <LanguageSwitch />
        </div>
        <div className="row">
          <div>
            <h2>{t.settings.appearance}</h2>
            <p className="sub">{t.settings.appearanceSub}</p>
          </div>
          <ThemeSwitch className="theme-switch-boxed" />
        </div>
        <div className="row">
          <div>
            <h2>{t.settings.yourWords}</h2>
            <p className="sub">{t.settings.yourWordsSub}</p>
          </div>
          <a className="button-secondary" href={api.csvUrl()} download>
            {t.words.csv}
          </a>
        </div>
        <div className="row">
          <div>
            <h2>{t.settings.session}</h2>
            <p className="sub">{me.email ?? t.common.admin}</p>
          </div>
          <button type="button" className="secondary" onClick={onLogout}>
            <Icon name="logout" size={18} />
            {t.common.logout}
          </button>
        </div>
      </section>
    </>
  );
}
