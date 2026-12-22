import type { SimilarChange } from '@engine/types';
import { Lozenge } from './Lozenge';

export function HistoryPanel({ history }: { history: SimilarChange[] }) {
  if (history.length === 0) {
    return <p className="empty">No similar closed changes found.</p>;
  }
  return (
    <ul className="entries">
      {history.map((item) => (
        <li key={item.key} className="entry">
          <h3 className="entry-title">
            {item.key} {item.summary}
          </h3>
          <p className="entry-meta">
            <Lozenge>{item.status}</Lozenge>
            {item.closedAt && <span>Closed {item.closedAt}</span>}
            <span>{Math.round(item.score * 100)}% of linked records in common</span>
          </p>
          {item.outcomes.length > 0 && (
            <div className="entry-block">
              <h4>What happened next</h4>
              <ul>
                {item.outcomes.map((outcome) => (
                  <li key={outcome.key}>
                    <strong>{outcome.key}</strong> {outcome.summary} ({outcome.status})
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="entry-block">
            <h4>Shared records</h4>
            <p>{item.sharedNodes.join(', ')}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
