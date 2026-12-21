import type { Category, CategoryAnalysis, GraphNode } from '@engine/types';

export function RecordsPanel({
  categories,
  onAssess,
  unclassified = [],
}: {
  categories: CategoryAnalysis[];
  onAssess?: (category: Category) => void;
  unclassified?: GraphNode[];
}) {
  const withRecords = categories.filter((category) => category.nodes.length > 0);
  const total = withRecords.reduce((count, category) => count + category.nodes.length, 0);

  return (
    <section className="card records-card" aria-labelledby="records-heading">
      <div className="section-heading">
        <h2 id="records-heading">Records</h2>
        <span className="muted">{total} linked</span>
      </div>

      {withRecords.length === 0 ? (
        <p className="muted">No linked records yet. Link records to this change in Jira.</p>
      ) : (
        withRecords.map((category) => (
          <details key={category.category} className="record-group">
            <summary>
              <span>{category.label}</span>
              <span className="record-summary-right">
                {category.required && (
                  <span className={`status-dot status-${category.status}`} aria-hidden="true" />
                )}
                <span className="record-count">{category.nodes.length}</span>
                {onAssess && (
                  <button
                    type="button"
                    className="record-assess"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onAssess(category.category);
                    }}
                  >
                    Assess
                  </button>
                )}
              </span>
            </summary>
            <ul>
              {category.nodes.map((node) => (
                <li key={node.key}>
                  <div className="record-key">{node.key}</div>
                  <div>{node.summary}</div>
                  <div className="muted">{node.status}</div>
                </li>
              ))}
            </ul>
          </details>
        ))
      )}

      {unclassified.length > 0 && (
        <details className="record-group">
          <summary>
            <span>Unclassified</span>
            <span className="record-count">{unclassified.length}</span>
          </summary>
          <p className="muted">
            These linked issues have no <code>kind-*</code> label. Add one to place them in an impact
            category.
          </p>
          <ul>
            {unclassified.map((node) => (
              <li key={node.key}>
                <div className="record-key">{node.key}</div>
                <div>{node.summary}</div>
                <div className="muted">{node.status}</div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
