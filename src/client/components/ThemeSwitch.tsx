import { useTheme } from '../lib/theme';
import { Icon } from './Icon';

/** "Modo oscuro" on or off: a switch, so its state is read the same way by eye and by a screen reader. */
export function ThemeSwitch({ className = '' }: { className?: string }) {
  const [theme, toggle] = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" role="switch" aria-checked={dark} className={`theme-switch ${className}`} onClick={toggle}>
      <Icon name="moon" size={18} />
      <span className="theme-switch-label">Modo oscuro</span>
      <span className="switch" aria-hidden="true">
        <span className="switch-knob" />
      </span>
    </button>
  );
}
