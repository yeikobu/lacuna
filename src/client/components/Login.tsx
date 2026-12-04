import { useEffect, useState, type FormEvent } from 'react';
import type { AuthOptions } from '../../shared/types';
import { api, RateLimitedError, UnauthorizedError } from '../api';

export function Login({ onSignedIn }: { onSignedIn: () => Promise<boolean> }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<AuthOptions | null>(null);

  useEffect(() => {
    api
      .authOptions()
      .then(setOptions)
      .catch(() => setOptions({ google: true, password: false }));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.login(password);
      // The password was right; if the dashboard still says signed out, the browser dropped the cookie.
      if (!(await onSignedIn())) {
        setError('La contraseña es correcta, pero el navegador no guardó la sesión. Revisa que acepte cookies de este sitio.');
      }
    } catch (err) {
      setError(
        err instanceof UnauthorizedError
          ? 'Contraseña incorrecta.'
          : err instanceof RateLimitedError
            ? 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.'
            : 'No se pudo entrar. Inténtalo de nuevo.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="narrow">
      <h1>
        <a href="/" className="home-link">
          Lacuna
        </a>
      </h1>
      <p className="sub">Entra para ver tu progreso.</p>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {options?.google && (
        <a className="google-button" href="/auth/google/start?return=/app/">
          <GoogleMark />
          Continuar con Google
        </a>
      )}
      {options?.password && (
        <details className="password-login" open={!options.google}>
          <summary>Entrar con la contraseña de administrador</summary>
          <PasswordForm password={password} setPassword={setPassword} busy={busy} onSubmit={submit} />
        </details>
      )}
    </main>
  );
}

function PasswordForm(props: {
  password: string;
  setPassword: (value: string) => void;
  busy: boolean;
  onSubmit: (event: FormEvent) => void;
}) {
  const { password, setPassword, busy, onSubmit: submit } = props;
  return (
      <form className="login" onSubmit={submit}>
        <label>
          Contraseña
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
  );
}

/** Google's "G", in its four brand colours, for the sign-in button. */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
