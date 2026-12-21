type CoverageRingProps = {
  covered: number;
  total: number;
  percent: number;
};

export function CoverageRing({ covered, total, percent }: CoverageRingProps) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, percent)) / 100);

  return (
    <div
      className="coverage"
      aria-label={`Coverage: ${covered} of ${total} required categories assessed, ${percent} percent`}
    >
      <svg viewBox="0 0 52 52" aria-hidden="true">
        <circle className="coverage-track" cx="26" cy="26" r={radius} />
        <circle
          className="coverage-value"
          cx="26"
          cy="26"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 26 26)"
        />
      </svg>
      <div className="coverage-copy">
        <strong>
          {covered}/{total}
        </strong>
        <span>covered</span>
      </div>
    </div>
  );
}
