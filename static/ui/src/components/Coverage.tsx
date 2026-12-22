export function Coverage({
  covered,
  total,
  percent,
}: {
  covered: number;
  total: number;
  percent: number;
}) {
  return (
    <span className="coverage">
      <span className="coverage-track" aria-hidden="true">
        <span className="coverage-fill" style={{ width: `${percent}%` }} />
      </span>
      <span>
        {covered} of {total}
      </span>
    </span>
  );
}
