/**
 * Small inline icon set. Status is always shown as icon plus text, never colour
 * alone, so these icons carry meaning in light, dark and high-contrast themes.
 */
export type IconName = 'check' | 'cross' | 'warning' | 'info' | 'arrow' | 'grid' | 'refresh';

const PATHS: Record<IconName, string> = {
  check: 'M4 8.5l2.5 2.5L12 5.5',
  cross: 'M5 5l6 6M11 5l-6 6',
  warning: 'M8 3.2L13.6 12.6H2.4L8 3.2zM8 7v2.6M8 11.1v.1',
  info: 'M8 7.2v4M8 4.9v.1',
  arrow: 'M6 4l4 4-4 4',
  grid: 'M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z',
  refresh: 'M12.5 6.5A4.6 4.6 0 0 0 4 5.2M3.5 9.5A4.6 4.6 0 0 0 12 10.8M12.8 3.4v3.3H9.5M3.2 12.6V9.3h3.3',
};

export function Icon({ name, size = 16, label }: { name: IconName; size?: number; label?: string }) {
  return (
    <svg
      className={`icon icon-${name}`}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {name === 'info' && <circle cx="8" cy="8" r="5.6" />}
      <path d={PATHS[name]} />
    </svg>
  );
}
