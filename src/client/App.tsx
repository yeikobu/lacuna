import { useCallback, useEffect, useState } from 'react';
import type { MeResponse, StatsResponse } from '../shared/types';
import { api, UnauthorizedError } from './api';
import { Brand } from './components/Brand';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { LoadingShell } from './components/Shell';
import { LegalAccept } from './components/LegalLinks';
import { SettingsForm } from './components/SettingsForm';
import { useT } from './i18n';
import { isLesson } from './lessons';
import { useRoute } from './lib/router';
import { rememberSignedIn, wasSignedIn } from './lib/session';
import { LessonPage } from './pages/LessonPage';

type State =
  | { kind: 'loading' }
  | { kind: 'signed-out' }
  | { kind: 'setup'; me: MeResponse }
  | { kind: 'ready'; me: MeResponse; stats: StatsResponse }
  | { kind: 'error' }
  | { kind: 'deleted' };

export function App() {
  const t = useT();
  const route = useRoute();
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

  useEffect(() => {
    if (state.kind === 'ready') rememberSignedIn(true);
    if (state.kind === 'signed-out' || state.kind === 'deleted') rememberSignedIn(false);
  }, [state.kind]);

  // Back from the assistant, what it recorded meanwhile: quietly, and if it fails what is on screen stays.
  const ready = state.kind === 'ready';
  useEffect(() => {
    if (!ready) return;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      api.stats().then(
        (stats) => setState((s) => (s.kind === 'ready' ? { ...s, stats } : s)),
        () => undefined,
      );
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [ready]);

  const signOut = useCallback(() => setState({ kind: 'signed-out' }), []);

  /** Signing out leaves the app for the landing (the Worker picks its language); a session that expires asks to sign in. */
  const logout = async () => {
    await api.logout();
    rememberSignedIn(false);
    // Should the Back button bring this page back as it was, it must not show the account that has just left.
    window.addEventListener('pageshow', () => setState({ kind: 'signed-out' }), { once: true });
    window.location.replace('/');
  };

  switch (state.kind) {
    case 'loading':
      return wasSignedIn() ? <LoadingShell /> : null;
    case 'signed-out':
      // A lesson can be read and practised without an account; everything else asks to sign in.
      if (isLesson(route)) {
        return (
          <main className="welcome lesson-public">
            <div className="card-head">
              <Brand href="/" />
              <a className="button-secondary" href="/app/">
                {t.login.signIn}
              </a>
            </div>
            <LessonPage route={route} me={null} onUnauthorized={signOut} />
          </main>
        );
      }
      return <Login onSignedIn={() => load()} />;
    case 'setup':
      return (
        <main className="welcome">
          <Brand href="/app/" />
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
            <Brand href="/app/" />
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
