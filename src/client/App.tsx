import { useCallback, useEffect, useState } from 'react';
import type { StatsResponse } from '../shared/types';
import { api, UnauthorizedError } from './api';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';

type State =
  | { kind: 'loading' }
  | { kind: 'signed-out' }
  | { kind: 'ready'; stats: StatsResponse }
  | { kind: 'error'; message: string };

export function App() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  /** Loads the dashboard; resolves to whether the browser has a valid session. */
  const load = useCallback(async (signal?: AbortSignal): Promise<boolean> => {
    try {
      setState({ kind: 'ready', stats: await api.stats(signal) });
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
    case 'error':
      return (
        <main className="narrow">
          <h1>Lacuna</h1>
          <p className="notice">{state.message}</p>
          <button onClick={() => void load()}>Reintentar</button>
        </main>
      );
    case 'ready':
      return <Dashboard stats={state.stats} onLogout={logout} onUnauthorized={signOut} />;
  }
}
