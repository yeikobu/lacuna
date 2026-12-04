import { useState, type FormEvent } from 'react';
import { api, UnauthorizedError } from '../api';

export function Login({ onSignedIn }: { onSignedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.login(password);
      onSignedIn();
    } catch (err) {
      setError(err instanceof UnauthorizedError ? 'Contraseña incorrecta.' : 'No se pudo entrar. Inténtalo de nuevo.');
      setBusy(false);
    }
  };

  return (
    <main className="narrow">
      <h1>Lacuna</h1>
      <p className="sub">Escribe tu contraseña para ver tu progreso.</p>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <form className="login" onSubmit={submit}>
        <label>
          Contraseña
          <input
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}
