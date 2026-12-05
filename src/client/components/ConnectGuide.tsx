import { useEffect, useRef, useState } from 'react';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { projectInstructions } from '../lib/projectInstructions';

type Device = 'desktop' | 'mobile';

/** A phone (narrow screen or touch only) starts on the mobile steps; the switch changes it. */
function guessDevice(): Device {
  return window.matchMedia('(max-width: 640px), (hover: none) and (pointer: coarse)').matches ? 'mobile' : 'desktop';
}

interface Props {
  me: MeResponse;
  /** Opens with the permission step in view (from the "no words yet" warning). */
  focusPermission?: boolean;
}

const SETTINGS = 'https://claude.ai/settings/connectors';

/** Step-by-step guide to add Lacuna to Claude as a custom connector (task 4.4). */
export function ConnectGuide({ me, focusPermission }: Props) {
  const t = useT();
  const g = t.connect;
  const mcpUrl = `${window.location.origin}/mcp`;
  const permissionRef = useRef<HTMLLIElement>(null);
  const [device, setDevice] = useState<Device>(guessDevice);

  useEffect(() => {
    if (focusPermission) permissionRef.current?.scrollIntoView({ block: 'start' });
  }, [focusPermission]);

  return (
    <div className="guide">
      <p className={`guide-status${me.claude.connected ? ' ok' : ''}`}>
        {me.claude.connected ? g.connectedSince(me.claude.since ? t.fmt.long.format(me.claude.since) : null) : g.once}
      </p>

      <div className="segmented" role="group" aria-label={g.where}>
        {(['desktop', 'mobile'] as const).map((d) => (
          <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)}>
            {g[d]}
          </button>
        ))}
      </div>

      <ol className="guide-steps">
        <li>
          <h3>{g.copyTitle}</h3>
          <CopyField label={g.address} value={mcpUrl} />
        </li>
        {device === 'desktop' ? (
          <>
            <li>
              <h3>{g.addTitle}</h3>
              <p>{g.desktopAdd(SETTINGS)}</p>
              <Shot src="/guide/1-add-menu.png" width={594} height={262} alt={g.desktopAddAlt} />
              <p>{g.desktopUrl}</p>
              <Shot src="/guide/2-server-url.png" width={562} height={334} alt={g.desktopUrlAlt} />
            </li>
            <li>
              <h3>{g.signInTitle}</h3>
              <p>{g.desktopSignIn(me.email)}</p>
              <Shot src="/guide/3-connected.png" width={594} height={445} alt={g.desktopConnectedAlt} />
            </li>
          </>
        ) : (
          <>
            <li>
              <h3>{g.addTitle}</h3>
              <p>{g.mobileSettings}</p>
              <Shot {...g.mobileShots.settings} alt={g.mobileSettingsAlt} narrow />
              <p>{g.mobileAdd}</p>
              <Shot {...g.mobileShots.add} alt={g.mobileAddAlt} narrow />
              <p>{g.mobileForm}</p>
              <Shot {...g.mobileShots.form} alt={g.mobileFormAlt} narrow />
            </li>
            <li>
              <h3>{g.signInTitle}</h3>
              <p>{g.mobileSignIn(me.email)}</p>
              <Shot {...g.mobileShots.continue} alt={g.mobileContinueAlt} narrow />
            </li>
          </>
        )}
        <li ref={permissionRef} className={focusPermission ? 'highlight' : undefined}>
          <h3>{g.permissionTitle}</h3>
          {device === 'desktop' ? (
            <>
              <p>{g.permission(SETTINGS)}</p>
              <Shot src="/guide/4-permissions.png" width={594} height={607} alt={g.permissionAlt} />
            </>
          ) : (
            <>
              <p>{g.permissionMobile}</p>
              <Shot {...g.permissionMobileShot} alt={g.permissionMobileAlt} narrow />
            </>
          )}
        </li>
        <li>
          <h3>{g.practiseTitle}</h3>
          <p>{g.practise}</p>
          <details className="guide-project">
            <summary>{g.projectSummary}</summary>
            <p>{g.projectText}</p>
            <CopyField label={g.projectLabel} value={projectInstructions(me.settings)} multiline />
          </details>
        </li>
      </ol>

      <p className="guide-note">{g.note}</p>
    </div>
  );
}

function Shot(props: { src: string; width: number; height: number; alt: string; narrow?: boolean }) {
  const { src, width, height, alt, narrow } = props;
  return (
    <img
      className={`guide-shot${narrow ? ' narrow' : ''}`}
      src={src}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
}

function CopyField({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  const t = useT();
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
        {copied ? t.common.copied : t.common.copy}
      </button>
    </div>
  );
}
