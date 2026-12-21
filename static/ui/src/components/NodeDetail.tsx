import type { GraphNode } from '@engine/types';
import { openIssue } from '../lib/host';
import { Icon } from './Icon';

export function NodeDetail({ node, onClose }: { node: GraphNode; onClose: () => void }) {
  const live = node.source === 'jira';
  return (
    <div className="node-detail" role="region" aria-label={`Details for ${node.key}`}>
      <div className="node-detail-top">
        <div>
          <div className="node-detail-key">{node.key}</div>
          <p>{node.summary}</p>
          <p className="muted">
            {node.kind.replace('-', ' ')} - {node.status}
          </p>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close details">
          <Icon name="cross" size={12} />
        </button>
      </div>
      {live ? (
        <button type="button" className="link-button" onClick={() => void openIssue(node.key)}>
          Open {node.key} in Jira
          <Icon name="arrow" size={12} />
        </button>
      ) : (
        <p className="muted node-detail-note">Demo record. Not a live Jira issue.</p>
      )}
    </div>
  );
}
