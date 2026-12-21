import {
  EVIDENCE_SOURCE_LABEL,
  EVIDENCE_SUGGESTION_LABEL,
} from '@engine/evidence';
import type {
  EvidenceJiraMatch,
  EvidenceSnapshotMeta,
  ExternalEvidence,
} from '@engine/types';

type ContextGroup = {
  key: string;
  summary: string;
  matches: EvidenceJiraMatch[];
};

function groupContext(matches: EvidenceJiraMatch[]): ContextGroup[] {
  const groups = new Map<string, ContextGroup>();
  for (const match of matches) {
    const id = `${match.key}|${match.summary}`;
    const group = groups.get(id) ?? { key: match.key, summary: match.summary, matches: [] };
    group.matches.push(match);
    groups.set(id, group);
  }
  return [...groups.values()];
}

export function ExternalEvidencePanel({
  items,
  meta,
  warnings = [],
}: {
  items: ExternalEvidence[];
  meta?: EvidenceSnapshotMeta;
  warnings?: string[];
}) {
  return (
    <section className="card evidence-card" aria-labelledby="evidence-heading">
      <div className="section-heading">
        <h2 id="evidence-heading">External evidence</h2>
        <span className="evidence-source-pill">Public FDA snapshot</span>
      </div>

      <p className="evidence-intro">
        Separate from Jira records. These public signals do not change the Jira risk score and do
        not establish that this change will cause the same outcome.
      </p>

      {warnings.length > 0 && (
        <div className="evidence-warning" role="status">
          <strong>Snapshot warnings</strong>
          <ul>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {items.length === 0 ? (
        <div className="evidence-empty">
          <p>No matching public evidence found in the checked-in snapshot.</p>
          <p className="muted">
            This means the curated snapshot has no explicit match, not that the change has no
            external risk.
          </p>
        </div>
      ) : (
        <ul className="evidence-list">
          {items.map((item) => (
            <li key={item.id} className="evidence-item">
              <div className="evidence-top">
                <span
                  className={`evidence-badge ${
                    item.source === 'openfda-recall'
                      ? 'evidence-badge-recall'
                      : 'evidence-badge-shortage'
                  }`}
                >
                  {EVIDENCE_SOURCE_LABEL[item.source]}
                </span>
                <span className={`evidence-level evidence-level-${item.relevance}`}>
                  {item.relevance} relevance
                </span>
                <span className="evidence-level evidence-level-muted">
                  {item.confidence} match confidence
                </span>
              </div>

              <div className="evidence-title">{item.title}</div>
              <p className="evidence-summary">{item.summary}</p>

              <div className="evidence-match">
                <span className="muted">Why it matched:</span> {item.matchedOn.join('; ')}
              </div>

              {item.matchedJiraContext.length > 0 && (
                <div className="evidence-context">
                  <span className="muted">Matched Jira context:</span>
                  <ul>
                    {groupContext(item.matchedJiraContext).map((context) => (
                      <li key={`${context.key}-${context.summary}`}>
                        <span className="evidence-context-key">{context.key}</span>
                        <span className="evidence-context-summary">{context.summary}</span>
                        <span className="evidence-context-term">
                          {context.matches
                            .map((match) =>
                              match.matchedTerm === match.term
                                ? `${match.field}: ${match.term}`
                                : `${match.field}: ${match.term} via "${match.matchedTerm}"`,
                            )
                            .join('; ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.suggestedCategories.length > 0 && (
                <div className="evidence-suggestions">
                  <span className="muted">Suggested review areas:</span>{' '}
                  {item.suggestedCategories
                    .map((category) => EVIDENCE_SUGGESTION_LABEL[category])
                    .join(', ')}
                  .{' '}
                  <span className="evidence-suggestion-note">
                    Suggestions only; not assessments and not part of the risk score.
                  </span>
                </div>
              )}

              <div className="evidence-meta">
                <span>Source ID {item.id}</span>
                <span>Retrieved {item.provenance.retrievedAt}</span>
                {item.publishedAt && <span>Published {item.publishedAt}</span>}
                <a href={item.url} target="_blank" rel="noreferrer">
                  View official record
                </a>
              </div>

              <p className="evidence-disclaimer">{item.disclaimer}</p>
            </li>
          ))}
        </ul>
      )}

      <p className="evidence-footnote">
        {meta
          ? `${meta.label} retrieved ${meta.retrievedAt}. Checked-in snapshot, not live data.`
          : 'Checked-in public snapshot, not live data.'}
      </p>
    </section>
  );
}
