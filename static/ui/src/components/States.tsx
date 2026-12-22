import { Button } from './Button';
import { Icon } from './Icon';

export function Loading({ label }: { label: string }) {
  return (
    <div className="app" role="status" aria-label={label}>
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-block" />
      <div className="skeleton skeleton-block" />
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="app">
      <div className="message message-danger" role="alert">
        <Icon name="error" />
        <div className="message-body">
          <h1 className="message-title">{title}</h1>
          <p>{message}</p>
          <Button compact onClick={onRetry}>
            Try again
          </Button>
        </div>
      </div>
    </div>
  );
}

export function InlineError({ children }: { children: string }) {
  return (
    <div className="message message-danger" role="alert">
      <Icon name="error" />
      <p className="message-body">{children}</p>
    </div>
  );
}

/** Why the reader still sees demo data after asking for live data. */
export function LiveUnavailable({ reason }: { reason: string }) {
  return (
    <div className="message message-information" role="status">
      <Icon name="information" />
      <p className="message-body">{reason}</p>
    </div>
  );
}

export function DataNotes({ notes }: { notes: string[] }) {
  if (notes.length === 0) {
    return null;
  }
  return (
    <details className="notes">
      <summary>Data notes</summary>
      <ul>
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </details>
  );
}

export function SafetyFooter() {
  return (
    <footer className="safety">
      <p>
        <strong>Decision support only.</strong> A qualified human must review and approve every
        assessment. Not 21 CFR Part 11 compliant or GxP validated. Required categories are a
        configurable heuristic, not regulatory advice. No real patient or production data.
      </p>
    </footer>
  );
}
