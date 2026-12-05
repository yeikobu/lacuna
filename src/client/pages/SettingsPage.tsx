import { useEffect, useState } from 'react';
import type { MeResponse, UserSettings } from '../../shared/types';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { PageHead } from '../components/PageHead';
import { SettingsForm } from '../components/SettingsForm';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { Link } from '../lib/router';

interface Props {
  me: MeResponse;
  onSaved: (settings: UserSettings) => void;
  onUnauthorized: () => void;
  onLogout: () => void;
}

/** Ajustes: how Claude adapts to you, the connection, your data and your session. */
export function SettingsPage({ me, onSaved, onUnauthorized, onLogout }: Props) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [saved]);

  return (
    <>
      <PageHead title="Ajustes" />

      <section className="card">
        <h2>Cómo te habla Claude</h2>
        <p className="sub">Claude lee estos ajustes cada vez que empieza una conversación con Lacuna.</p>
        <SettingsForm
          initial={me.settings}
          submitLabel="Guardar cambios"
          onSaved={(settings) => {
            onSaved(settings);
            setSaved(true);
          }}
          onUnauthorized={onUnauthorized}
        />
        <p className="saved" role="status">
          {saved ? 'Cambios guardados.' : ''}
        </p>
      </section>

      <section className="card rows">
        <div className="row">
          <div>
            <h2>Claude</h2>
            <p className="sub">
              {me.claude.connected ? 'Conectado. La guía sigue aquí por si lo añades en otra cuenta.' : 'Aún no está conectado.'}
            </p>
          </div>
          <Link to="conectar" className="button-secondary">
            {me.claude.connected ? 'Ver la guía' : 'Conectar Claude'}
          </Link>
        </div>
        <div className="row">
          <div>
            <h2>Apariencia</h2>
            <p className="sub">Por defecto sigue la de tu sistema. Lo que elijas se recuerda en este navegador.</p>
          </div>
          <ThemeSwitch className="theme-switch-boxed" />
        </div>
        <div className="row">
          <div>
            <h2>Tus palabras</h2>
            <p className="sub">Todas en un archivo CSV, para Excel, Numbers, Google Sheets o Anki.</p>
          </div>
          <a className="button-secondary" href={api.csvUrl()} download>
            Descargar CSV
          </a>
        </div>
        <div className="row">
          <div>
            <h2>Sesión</h2>
            <p className="sub">{me.email ?? 'Administrador'}</p>
          </div>
          <button type="button" className="secondary" onClick={onLogout}>
            <Icon name="logout" size={18} />
            Cerrar sesión
          </button>
        </div>
      </section>
    </>
  );
}
