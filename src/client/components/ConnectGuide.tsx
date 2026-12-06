import { useEffect, useRef, useState } from 'react';
import type { MeResponse } from '../../shared/types';
import { useT } from '../i18n';
import { projectInstructions } from '../lib/projectInstructions';

type Device = 'desktop' | 'mobile';
/** The assistants the guide shows step by step; any other that connects to MCP servers follows "other". */
type Assistant = 'claude' | 'chatgpt' | 'other';

/** A phone (narrow screen or touch only) starts on the mobile steps; the switch changes it. */
function guessDevice(): Device {
  return window.matchMedia('(max-width: 640px), (hover: none) and (pointer: coarse)').matches ? 'mobile' : 'desktop';
}

/** Starts on ChatGPT when that is the only one connected; on Claude otherwise. */
function guessAssistant(me: MeResponse): Assistant {
  const names = me.assistants.map((a) => a.name);
  return names.includes('ChatGPT') && !names.includes('Claude') ? 'chatgpt' : 'claude';
}

interface Props {
  me: MeResponse;
  /** Opens with the permission step in view (from the "no words yet" warning). */
  focusPermission?: boolean;
}

const SETTINGS = 'https://claude.ai/settings/connectors';

/**
 * Step-by-step guide to add Lacuna to an AI assistant as a custom connector (tasks 4.4 and 4.8): Claude, on a
 * computer or a phone, ChatGPT, or any other assistant that connects to MCP servers.
 */
export function ConnectGuide({ me, focusPermission }: Props) {
  const t = useT();
  const g = t.connect;
  const mcpUrl = `${window.location.origin}/mcp`;
  const permissionRef = useRef<HTMLLIElement>(null);
  const [assistant, setAssistant] = useState<Assistant>(() => guessAssistant(me));
  const [device, setDevice] = useState<Device>(guessDevice);

  useEffect(() => {
    if (focusPermission) permissionRef.current?.scrollIntoView({ block: 'start' });
  }, [focusPermission]);

  const connected = new Intl.ListFormat(t.locale, { type: 'conjunction' }).format(
    me.assistants.map((a) => g.connectedItem(a.name, t.fmt.long.format(a.since))),
  );
  const names: Record<Assistant, string> = { claude: 'Claude', chatgpt: 'ChatGPT', other: g.other };

  return (
    <div className="guide">
      <p className={`guide-status${me.assistants.length ? ' ok' : ''}`}>
        {me.assistants.length ? g.connectedList(connected) : g.once}
      </p>

      <div className="guide-switches">
        <div className="segmented" role="group" aria-label={g.which}>
          {(['claude', 'chatgpt', 'other'] as const).map((a) => (
            <button key={a} type="button" aria-pressed={assistant === a} onClick={() => setAssistant(a)}>
              {names[a]}
            </button>
          ))}
        </div>
        {assistant === 'claude' && (
          <div className="segmented" role="group" aria-label={g.where}>
            {(['desktop', 'mobile'] as const).map((d) => (
              <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)}>
                {g[d]}
              </button>
            ))}
          </div>
        )}
      </div>

      <ol className="guide-steps">
        <li>
          <h3>{g.copyTitle}</h3>
          <CopyField label={g.address} value={mcpUrl} />
        </li>
        {assistant === 'claude' && device === 'desktop' && (
          <>
            <li>
              <h3>{g.addTitle('Claude')}</h3>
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
        )}
        {assistant === 'claude' && device === 'mobile' && (
          <>
            <li>
              <h3>{g.addTitle('Claude')}</h3>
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
        {assistant === 'chatgpt' && (
          <>
            <li>
              <h3>{g.addTitle('ChatGPT')}</h3>
              <p>{g.chatgptAdd}</p>
              <Shot src="/guide/chatgpt-1-add.png" width={262} height={262} alt={g.chatgptAddAlt} />
              <p>{g.chatgptForm}</p>
              <Shot src="/guide/chatgpt-2-form.png" width={600} height={750} alt={g.chatgptFormAlt} />
            </li>
            <li>
              <h3>{g.signInTitle}</h3>
              <p>{g.chatgptSignIn(me.email)}</p>
              <Shot src="/guide/chatgpt-3-continue.png" width={448} height={355} alt={g.chatgptContinueAlt} />
            </li>
          </>
        )}
        {assistant === 'other' && (
          <>
            <li>
              <h3>{g.addTitle(t.locale === 'es' ? 'tu asistente' : 'your assistant')}</h3>
              <p>{g.otherAdd}</p>
            </li>
            <li>
              <h3>{g.signInTitle}</h3>
              <p>{g.otherSignIn(me.email)}</p>
            </li>
          </>
        )}
        <li ref={permissionRef} className={focusPermission ? 'highlight' : undefined}>
          {assistant === 'claude' ? (
            <>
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
            </>
          ) : (
            <>
              <h3>{g.permissionGenericTitle}</h3>
              <p>{g.permissionGeneric}</p>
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

      <p className="guide-note">{assistant === 'claude' ? g.note : assistant === 'chatgpt' ? g.chatgptNote : g.otherNote}</p>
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
      // A small screenshot keeps its own size instead of stretching to the column.
      style={width < 480 ? { maxWidth: width } : undefined}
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
