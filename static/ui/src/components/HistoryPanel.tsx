import type { SimilarChange } from '@engine/types';

export function HistoryPanel({ history }: { history: SimilarChange[] }) {
  return (
    <section className="card history-card" aria-labelledby="history-heading">
      <div className="section-heading">
        <h2 id="history-heading">Prior changes</h2>
        <span className="count-pill">{history.length}</span>
      </div>

      {history.length === 0 ? (
        <p className="muted">No similar closed changes found.</p>
      ) : (
        <ul className="history-list">
          {history.map((item) => (
            <li key={item.key} className="history-item">
              <div className="history-top">
                <strong>{item.key}</strong>
                <span className="muted">{Math.round(item.score * 100)}% overlap</span>
              </div>
              <p>{item.summary}</p>
              <div className="chip-row">
                <span className="chip chip-muted">{item.status}</span>
                {item.closedAt && <span className="chip chip-muted">Closed {item.closedAt}</span>}
              </div>
              <div className="shared">
                <span className="muted">Shared records:</span>
                {item.sharedNodes.map((key) => (
                  <span key={key} className="chip chip-shared">
                    {key}
                  </span>
                ))}
              </div>
              {item.outcomes.length > 0 && (
                <div className="outcomes">
                  <div className="outcomes-label">Outcome</div>
                  {item.outcomes.map((outcome) => (
                    <div key={outcome.key} className="outcome">
                      <span className="outcome-dot" aria-hidden="true" />
                      <span>
                        <strong>{outcome.key}</strong> {outcome.summary}{' '}
                        <span className="muted">({outcome.status})</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
