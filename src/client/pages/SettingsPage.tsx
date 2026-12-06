import { useEffect, useState } from 'react';
import type { MeResponse, UserSettings } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { Icon } from '../components/Icon';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { Modal } from '../components/Modal';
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
  /** How many words the account holds, to say what deleting it takes with it. */
  words: number;
  /** The account is gone: show the goodbye page. */
  onDeleted: () => void;
}

/** Ajustes: how Claude adapts to you, the connection, your data and your session. */
export function SettingsPage({ me, onSaved, onUnauthorized, onLogout, words, onDeleted }: Props) {
  const t = useT();
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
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
            <p className="sub">
              {me.assistants.length
                ? t.settings.connected(
                    new Intl.ListFormat(t.locale, { type: 'conjunction' }).format(me.assistants.map((a) => a.name)),
                  )
                : t.settings.notConnected}
            </p>
          </div>
          <Link to="conectar" className="button-secondary">
            {me.assistants.length ? t.settings.seeGuide : t.settings.connect}
          </Link>
        </div>
        {me.admin && (
          <div className="row">
            <div>
              <h2>{t.routes.uso}</h2>
              <p className="sub">{t.usage.settingsRow}</p>
            </div>
            <Link to="uso" className="button-secondary">
              {t.usage.open}
            </Link>
          </div>
        )}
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
            <h2>{t.settings.allData}</h2>
            <p className="sub">{t.settings.allDataSub}</p>
          </div>
          <a className="button-secondary" href={api.accountUrl()} download>
            {t.settings.downloadData}
          </a>
        </div>
        <div className="row">
          <div>
            <h2>{t.settings.supportTitle}</h2>
            <p className="sub">{t.settings.supportSub}</p>
          </div>
          <a className="button-secondary" href={t.shell.supportUrl}>
            <Icon name="coffee" size={18} />
            {t.settings.supportButton}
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

      <section className="card rows">
        <div className="row">
          <div>
            <h2>{t.settings.deleteTitle}</h2>
            <p className="sub">{t.settings.deleteSub}</p>
          </div>
          <button type="button" className="danger" onClick={() => setDeleting(true)}>
            {t.settings.deleteButton}
          </button>
        </div>
      </section>

      <Modal small open={deleting} title={t.deleteAccount.title} onClose={() => setDeleting(false)}>
        <DeleteAccount words={words} onCancel={() => setDeleting(false)} onDeleted={onDeleted} onUnauthorized={onUnauthorized} />
      </Modal>
    </>
  );
}

/** The last question before deleting the account (task 5.1): what goes, and the gentler options. */
function DeleteAccount(props: { words: number; onCancel: () => void; onDeleted: () => void; onUnauthorized: () => void }) {
  const { words, onCancel, onDeleted, onUnauthorized } = props;
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await api.deleteAccount();
      onDeleted();
    } catch (err) {
      if (err instanceof UnauthorizedError) onUnauthorized();
      else setError(t.deleteAccount.failed);
      setBusy(false);
    }
  };
  return (
    <div className="confirm">
      <p>{t.deleteAccount.text(words)}</p>
      <p className="sub">{t.deleteAccount.gentler(api.accountUrl())}</p>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="settings-actions">
        <button className="danger" disabled={busy} onClick={() => void confirm()}>
          {busy ? t.deleteAccount.deleting : t.deleteAccount.confirm}
        </button>
        {/* Focus starts on the safe choice: Enter must never delete. */}
        <button type="button" className="link" onClick={onCancel} autoFocus>
          {t.common.cancel}
        </button>
      </div>
    </div>
  );
}
