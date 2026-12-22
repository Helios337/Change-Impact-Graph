import {
  EVIDENCE_SOURCE_LABEL,
  EVIDENCE_SUGGESTION_LABEL,
} from '@engine/evidence';
import type {
  EvidenceJiraMatch,
  EvidenceSnapshotMeta,
  ExternalEvidence,
} from '@engine/types';
import { summaryWithoutKey } from '../lib/text';
import { Icon } from './Icon';
import { Lozenge } from './Lozenge';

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
    <section aria-label="External evidence">
      <p className="lead">
        Public FDA signals that name this product or material. They are separate from your Jira
        records: they do not change the risk score, and do not show that this change will have the
        same outcome.
      </p>

      {warnings.length > 0 && (
        <div className="message message-warning" role="status">
          <Icon name="warning" />
          <div className="message-body">
            <h3 className="message-title">Snapshot warnings</h3>
            <ul>
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="empty">
          No matching public evidence found in the checked-in snapshot. This does not mean the change
          has no external risk.
        </p>
      ) : (
        <ul className="entries">
          {items.map((item) => (
            <li key={item.id} className="entry">
              <h3 className="entry-title">{item.title}</h3>
              <p className="entry-meta">
                <Lozenge>{EVIDENCE_SOURCE_LABEL[item.source]}</Lozenge>
                <span>{capitalise(item.relevance)} relevance</span>
                <span>{capitalise(item.confidence)} match confidence</span>
                {item.publishedAt && <span>Published {item.publishedAt}</span>}
              </p>
              <p>{item.summary}</p>

              {item.matchedJiraContext.length > 0 && (
                <div className="entry-block">
                  <h4>Matched in Jira</h4>
                  <ul>
                    {groupContext(item.matchedJiraContext).map((context) => (
                      <li key={`${context.key}-${context.summary}`}>
                        <strong>{context.key}</strong>{' '}
                        {summaryWithoutKey(context.key, context.summary)}
                        <span className="subtle">
                          {' '}
                          (
                          {context.matches
                            .map((match) =>
                              match.matchedTerm === match.term
                                ? `${match.field}: ${match.term}`
                                : `${match.field}: ${match.term} via "${match.matchedTerm}"`,
                            )
                            .join('; ')}
                          )
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.suggestedCategories.length > 0 && (
                <div className="entry-block">
                  <h4>Suggested review areas</h4>
                  <p>
                    {item.suggestedCategories
                      .map((category) => EVIDENCE_SUGGESTION_LABEL[category])
                      .join(', ')}
                    . Suggestions only, not assessments.
                  </p>
                </div>
              )}

              <p className="entry-meta">
                <a className="link" href={item.url} target="_blank" rel="noreferrer">
                  View official record {item.id}
                </a>
                <span>Retrieved {item.provenance.retrievedAt}</span>
              </p>
              <p className="entry-disclaimer">{item.disclaimer}</p>
            </li>
          ))}
        </ul>
      )}

      <p className="empty">
        {meta
          ? `${meta.label} retrieved ${meta.retrievedAt}. Checked-in snapshot, not live data.`
          : 'Checked-in public snapshot, not live data.'}
      </p>
    </section>
  );
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
