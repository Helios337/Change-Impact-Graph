import type { GraphNode } from '@engine/types';

export function NodeDetail({ node }: { node: GraphNode }) {
  return (
    <div className="node-detail">
      <div className="node-detail-key">{node.key}</div>
      <p>{node.summary}</p>
      <p className="muted">
        {node.kind.replace('-', ' ')} - {node.status}
      </p>
      {node.url ? (
        <a href={node.url} target="_blank" rel="noreferrer">
          Open in Jira
        </a>
      ) : (
        <p className="muted node-detail-note">Demo record. Not a live Jira issue.</p>
      )}
    </div>
  );
}
