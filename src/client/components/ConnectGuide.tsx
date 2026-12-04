import { useEffect, useRef, useState } from 'react';
import type { MeResponse } from '../../shared/types';
import { projectInstructions } from '../lib/projectInstructions';


interface Props {
  me: MeResponse;
  /** Opens with the permission step in view (from the "no words yet" warning). */
  focusPermission?: boolean;
}

/** Step-by-step guide to add Lacuna to Claude as a custom connector (task 4.4). */
export function ConnectGuide({ me, focusPermission }: Props) {
  const mcpUrl = `${window.location.origin}/mcp`;
  const permissionRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (focusPermission) permissionRef.current?.scrollIntoView({ block: 'start' });
  }, [focusPermission]);

  return (
    <div className="guide">
      <p className={`guide-status${me.claude.connected ? ' ok' : ''}`}>
        {me.claude.connected
          ? `Claude está conectado desde el ${formatDate(me.claude.since)}. Esta guía queda aquí por si lo conectas en otra cuenta.`
          : 'Se hace una sola vez, desde el ordenador. Después Lacuna también aparece en la app de Claude del móvil.'}
      </p>

      <ol className="guide-steps">
        <li>
          <h3>Copia la dirección de Lacuna</h3>
          <CopyField label="Dirección del conector" value={mcpUrl} />
        </li>
        <li>
          <h3>Añádela en Claude como conector</h3>
          <p>
            En <a href="https://claude.ai/settings/connectors">claude.ai</a> o en la app de escritorio, abre{' '}
            <strong>Plugins</strong> (en versiones anteriores, <em>Settings → Connectors</em>), pulsa <strong>Add</strong>{' '}
            y elige <strong>Add custom connector</strong>.
          </p>
          <Shot src="/guide/1-add-menu.png" width={594} height={262} alt="Página «Your plugins» de Claude con el menú Add abierto y la opción «Add custom connector»." />
          <p>
            Pega la dirección en <strong>Server URL</strong> y pulsa <strong>Continue</strong>. Si te pide nombre, escribe{' '}
            <strong>Lacuna</strong>; si aparecen campos de OAuth, déjalos vacíos.
          </p>
          <Shot src="/guide/2-server-url.png" width={562} height={334} alt="Diálogo «Add custom connector» con https://lacuna-app.com/mcp escrito en «Server URL» y el botón Continue." />
        </li>
        <li>
          <h3>Inicia sesión y acepta</h3>
          <p>
            Claude abre una página de Lacuna: pulsa <strong>Continue with Google</strong>, entra con la misma cuenta
            {me.email ? ` (${me.email})` : ''} y pulsa <strong>Connect</strong>. Al volver, Lacuna aparece en Plugins como{' '}
            <strong>Connected</strong>.
          </p>
          <Shot src="/guide/3-connected.png" width={594} height={445} alt="Ficha del conector de Lacuna en Claude, marcado como Connected, con su dirección y sus herramientas." />
        </li>
        <li ref={permissionRef} className={focusPermission ? 'highlight' : undefined}>
          <h3>Deja que Claude use Lacuna sin preguntar</h3>
          <p>
            Por defecto Claude pide permiso cada vez que usa una herramienta, y en modo voz no basta con decir que sí: hay
            que tocar el aviso en la pantalla. Para practicar hablando sin interrupciones, abre Lacuna en{' '}
            <strong>Plugins</strong>, ve a <strong>Permissions</strong> y elige <strong>Always allow</strong> en{' '}
            <strong>Read-only tools</strong> y en <strong>Other tools</strong>. En <strong>Write/delete tools</strong>,
            pon <strong>Always allow</strong> en «Record how a word went» y deja «Delete a saved word» en{' '}
            <strong>Needs approval</strong>, para que borrar siempre te pregunte.
          </p>
          <Shot src="/guide/4-permissions.png" width={594} height={607} alt="Pestaña Permissions del conector de Lacuna, con las herramientas agrupadas en Read-only tools, Write/delete tools y Other tools, cada una con su permiso." />
        </li>
        <li>
          <h3>Practica</h3>
          <p>
            Abre una conversación nueva, por voz o escrita, y di por ejemplo <em>«Let's practise my English»</em>. Claude
            empezará con las palabras que te toca repasar.
          </p>
          <details className="guide-project">
            <summary>Opcional: instrucciones para un Proyecto de Claude</summary>
            <p>
              Si creas un Proyecto en Claude (por ejemplo, «English speaking») y pegas esto en sus instrucciones, cada
              conversación de ese Proyecto empezará igual. Ya llevan tu idioma y tu nivel.
            </p>
            <CopyField label="Instrucciones del Proyecto" value={projectInstructions(me.settings)} multiline />
          </details>
        </li>
      </ol>

      <p className="guide-note">
        Necesitas una cuenta de Claude que permita añadir conectores personalizados. En el plan gratuito solo se puede
        tener uno, y en las cuentas de empresa (Team o Enterprise) solo el propietario puede añadirlos.
      </p>
    </div>
  );
}

function Shot({ src, width, height, alt }: { src: string; width: number; height: number; alt: string }) {
  return <img className="guide-shot" src={src} width={width} height={height} alt={alt} loading="lazy" decoding="async" />;
}

function CopyField({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // No clipboard access (an old browser, or permission refused): select it so Cmd/Ctrl+C works.
      fieldRef.current?.select();
    }
  };

  return (
    <div className={`copy${multiline ? ' multiline' : ''}`}>
      {multiline ? (
        <textarea ref={fieldRef} readOnly value={value} rows={9} aria-label={label} onFocus={(e) => e.target.select()} />
      ) : (
        <input ref={fieldRef} readOnly value={value} aria-label={label} onFocus={(e) => e.target.select()} />
      )}
      <button type="button" onClick={copy} aria-live="polite">
        {copied ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  );
}

function formatDate(ms: number | null): string {
  if (!ms) return 'hace poco';
  return new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
}
