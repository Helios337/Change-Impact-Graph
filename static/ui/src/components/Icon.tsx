/**
 * Small inline icon set on a 16px grid. Status icons differ in shape as well as
 * colour, so state still reads in dark mode, greyscale and forced colours.
 */
export type IconName =
  | 'success'
  | 'warning'
  | 'error'
  | 'information'
  | 'missing'
  | 'optional'
  | 'risk-high'
  | 'risk-medium'
  | 'risk-low'
  | 'close'
  | 'refresh';

const FILLED: Partial<Record<IconName, { shape: string; glyph: string }>> = {
  success: {
    shape: 'M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1z',
    glyph: 'M5 8.2l2.1 2.1L11 6.2',
  },
  warning: {
    shape: 'M6.9 1.9a1.3 1.3 0 0 1 2.2 0l5.7 10.2a1.3 1.3 0 0 1-1.1 1.9H2.3a1.3 1.3 0 0 1-1.1-1.9L6.9 1.9z',
    glyph: 'M8 5.6v3.2M8 11.3v.1',
  },
  error: {
    shape: 'M5.1 1h5.8L15 5.1v5.8L10.9 15H5.1L1 10.9V5.1L5.1 1z',
    glyph: 'M8 4.5v4M8 11.3v.1',
  },
  information: {
    shape: 'M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1z',
    glyph: 'M8 7.5v3.7M8 4.7v.1',
  },
};

const STROKED: Partial<Record<IconName, string>> = {
  'risk-high': 'M3.5 9.5L8 5l4.5 4.5',
  'risk-medium': 'M3 6h10M3 10h10',
  'risk-low': 'M3.5 6.5L8 11l4.5-4.5',
  close: 'M4 4l8 8M12 4l-8 8',
  refresh: 'M13 7A5.2 5.2 0 0 0 3.6 5.2M3 9a5.2 5.2 0 0 0 9.4 1.8M3.2 2.5v3h3M12.8 13.5v-3h-3',
};

export function Icon({ name, size = 16, label }: { name: IconName; size?: number; label?: string }) {
  const filled = FILLED[name];
  const stroked = STROKED[name];
  return (
    <svg
      className={`icon icon-${name}`}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {filled && (
        <>
          <path d={filled.shape} fill="currentColor" />
          <path d={filled.glyph} className="icon-glyph" />
        </>
      )}
      {name === 'missing' && (
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeDasharray="2.6 2.3" />
      )}
      {name === 'optional' && <circle cx="8" cy="8" r="3" fill="currentColor" />}
      {stroked && <path d={stroked} stroke="currentColor" />}
    </svg>
  );
}
