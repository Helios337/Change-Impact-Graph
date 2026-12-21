export function Loading({ label }: { label: string }) {
  return (
    <div className="app" aria-busy="true" aria-label={label}>
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-title" />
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
      <div className="error-card" role="alert">
        <h1>{title}</h1>
        <p>{message}</p>
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}

export function SafetyFooter() {
  return (
    <footer className="panel-footer">
      <p>
        <strong>Decision support only.</strong> A qualified human must review and approve every
        assessment.
      </p>
      <p>
        Not 21 CFR Part 11 compliant or GxP validated. Required categories are a configurable
        heuristic, not regulatory advice. No real patient or production data.
      </p>
    </footer>
  );
}
