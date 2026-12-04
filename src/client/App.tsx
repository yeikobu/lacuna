import { useCallback, useEffect, useState } from 'react';
import type { MeResponse, StatsResponse } from '../shared/types';
import { api, UnauthorizedError } from './api';
import { Brand } from './components/Brand';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { SettingsForm } from './components/SettingsForm';

type State =
  | { kind: 'loading' }
  | { kind: 'signed-out' }
  | { kind: 'setup'; me: MeResponse }
  | { kind: 'ready'; me: MeResponse; stats: StatsResponse }
  | { kind: 'error'; message: string };

export function App() {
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
      else setState({ kind: 'error', message: 'No se pudieron cargar tus datos. Inténtalo de nuevo.' });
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
          <h1>Te damos la bienvenida a Lacuna</h1>
          <p className="sub">Tres preguntas para que Claude se adapte a ti. Puedes cambiarlas cuando quieras en Ajustes.</p>
          <SettingsForm
            initial={state.me.settings}
            submitLabel="Empezar"
            onSaved={() => void load()}
            onUnauthorized={signOut}
          />
        </main>
      );
    case 'error':
      return (
        <main className="narrow">
          <h1>
            <Brand />
          </h1>
          <p className="notice">{state.message}</p>
          <button onClick={() => void load()}>Reintentar</button>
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
        />
      );
  }
}
