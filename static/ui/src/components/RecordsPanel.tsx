import type { CategoryAnalysis, GraphNode } from '@engine/types';
import { openIssue } from '../lib/host';
import { summaryWithoutKey } from '../lib/text';
import { Lozenge } from './Lozenge';

export function RecordsPanel({
  categories,
  unclassified = [],
}: {
  categories: CategoryAnalysis[];
  unclassified?: GraphNode[];
}) {
  const rows = [
    ...categories.flatMap((area) => area.nodes.map((node) => ({ node, area: area.label }))),
    ...unclassified.map((node) => ({ node, area: 'Unclassified' })),
  ];

  if (rows.length === 0) {
    return <p className="empty">No linked records yet. Link records to this change in Jira.</p>;
  }

  return (
    <>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Key</th>
              <th scope="col">Summary</th>
              <th scope="col">Impact area</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ node, area }) => (
              <tr key={`${area}-${node.key}`}>
                <th scope="row">
                  <IssueKey node={node} />
                </th>
                <td>{summaryWithoutKey(node.key, node.summary)}</td>
                <td>{area}</td>
                <td>
                  <Lozenge>{node.status}</Lozenge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {unclassified.length > 0 && (
        <p className="empty">
          Unclassified records have no <code>kind-*</code> label. Add one in Jira to place them in an
          impact area.
        </p>
      )}
    </>
  );
}

function IssueKey({ node }: { node: GraphNode }) {
  return node.source === 'jira' ? (
    <button type="button" className="link" onClick={() => void openIssue(node.key)}>
      {node.key}
    </button>
  ) : (
    <>{node.key}</>
  );
}
