import { useT } from '../i18n';
import { useTheme } from '../lib/theme';

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * "Modo oscuro" on or off: a switch, so its state is read the same way by eye and by a screen reader.
 * The knob carries a sun that rolls across and becomes a moon: its rays draw in and a bite slides over it.
 */
export function ThemeSwitch({ className = '' }: { className?: string }) {
  const t = useT();
  const [theme, toggle] = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" role="switch" aria-checked={dark} className={`theme-switch ${className}`} onClick={toggle}>
      <span className="theme-switch-label">{t.common.darkMode}</span>
      <span className="switch" aria-hidden="true">
        <span className="switch-star" />
        <span className="switch-star" />
        <span className="switch-star" />
        <span className="switch-knob">
          <svg className="sun-moon" viewBox="0 0 24 24" width="14" height="14">
            <g className="sun-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {RAYS.map((deg) => (
                <line key={deg} x1="12" y1="2.5" x2="12" y2="5" transform={`rotate(${deg} 12 12)`} />
              ))}
            </g>
            <circle className="sun-body" cx="12" cy="12" r="4.5" fill="currentColor" />
            <circle className="moon-bite" cx="16.5" cy="8" r="5.5" />
          </svg>
        </span>
      </span>
    </button>
  );
}
