import { useCallback, useEffect, useState } from 'react';
import type { MeResponse, StatsResponse } from '../shared/types';
import { api, UnauthorizedError } from './api';
import { Brand } from './components/Brand';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { LegalAccept } from './components/LegalLinks';
import { SettingsForm } from './components/SettingsForm';
import { useT } from './i18n';

type State =
  | { kind: 'loading' }
  | { kind: 'signed-out' }
  | { kind: 'setup'; me: MeResponse }
  | { kind: 'ready'; me: MeResponse; stats: StatsResponse }
  | { kind: 'error' }
  | { kind: 'deleted' };

export function App() {
  const t = useT();
  const [state, setState] = useState<State>({ kind: 'loading' });

  /** Loads who is signed in and their dashboard; resolves to whether the browser has a valid session. */
  const load = useCallback(async (signal?: AbortSignal): Promise<boolean> => {
    try {
      const [me, stats] = await Promise.all([api.me(signal), api.stats(signal)]);
      setState(me.needsSetup ? { kind: 'setup', me } : { kind: 'ready', me, stats });
      return true;
    } catch (error) {
      if (signal?.aborted) return false;
      if (error instanceof UnauthorizedError) setState({ kind: 'signed-out' });
      else setState({ kind: 'error' });
      return false;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const signOut = useCallback(() => setState({ kind: 'signed-out' }), []);

  const logout = async () => {
    await api.logout();
    setState({ kind: 'signed-out' });
  };

  switch (state.kind) {
    case 'loading':
      return null;
    case 'signed-out':
      return <Login onSignedIn={() => load()} />;
    case 'setup':
      return (
        <main className="welcome">
          <Brand />
          <h1>{t.app.welcomeTitle}</h1>
          <p className="sub">{t.app.welcomeSub}</p>
          <SettingsForm
            initial={state.me.settings}
            submitLabel={t.app.start}
            onSaved={() => void load()}
            onUnauthorized={signOut}
          />
          <LegalAccept />
        </main>
      );
    case 'error':
      return (
        <main className="narrow">
          <h1>
            <Brand />
          </h1>
          <p className="notice">{t.app.loadFailed}</p>
          <button onClick={() => void load()}>{t.app.retry}</button>
        </main>
      );
    case 'ready':
      return (
        <Dashboard
          me={state.me}
          stats={state.stats}
          onLogout={logout}
          onUnauthorized={signOut}
          onSettingsSaved={(settings) => setState({ ...state, me: { ...state.me, settings } })}
          onDataChanged={() => void load()}
          onAccountDeleted={() => setState({ kind: 'deleted' })}
        />
      );
    case 'deleted':
      return (
        <main className="narrow">
          <h1>
            <Brand href="/" />
          </h1>
          <h2>{t.deleteAccount.doneTitle}</h2>
          <p className="sub">{t.deleteAccount.doneText}</p>
          <a className="button" href="/">
            {t.deleteAccount.home}
          </a>
        </main>
      );
  }
}
