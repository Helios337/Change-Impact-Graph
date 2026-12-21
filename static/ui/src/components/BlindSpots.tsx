import type { BlindSpot, Category } from '@engine/types';

export function BlindSpots({
  blindSpots,
  onAssess,
}: {
  blindSpots: BlindSpot[];
  onAssess?: (category: Category) => void;
}) {
  return (
    <section className="card blindspots-card" aria-labelledby="gaps-heading">
      <div className="section-heading">
        <h2 id="gaps-heading">Blind spots</h2>
        <span className="count-pill">{blindSpots.length}</span>
      </div>

      {blindSpots.length === 0 ? (
        <p className="success">All required categories are covered.</p>
      ) : (
        <ul className="gap-list">
          {blindSpots.map((gap) => (
            <li
              key={gap.category}
              className={`gap ${gap.hasLinkedRecord ? 'gap-linked' : 'gap-empty'}`}
            >
              <span
                className={`gap-icon ${gap.hasLinkedRecord ? 'gap-icon-linked' : 'gap-icon-empty'}`}
                aria-hidden="true"
              >
                {gap.hasLinkedRecord ? '!' : '?'}
              </span>
              <div>
                <div className="gap-title">{gap.label}</div>
                <p className="gap-why">{gap.whyRequired}</p>
                <div className="gap-meta">
                  {gap.reason === 'missing-rationale'
                    ? `Record linked: ${gap.linkedNodeKeys.join(', ')} - add a rationale for "not impacted"`
                    : gap.hasLinkedRecord
                      ? `Linked but unassessed: ${gap.linkedNodeKeys.join(', ')}`
                      : 'No linked record'}
                </div>
              </div>
              {onAssess && (
                <button type="button" className="gap-action" onClick={() => onAssess(gap.category)}>
                  Assess
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
