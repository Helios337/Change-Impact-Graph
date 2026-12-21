import type { Edge, GraphNode, SimilarChange } from './types';

export const DEFAULT_SIMILARITY_THRESHOLD = 0.3;

export function neighbourKeys(key: string, edges: Edge[]): Set<string> {
  const neighbours = new Set<string>();
  for (const edge of edges) {
    if (edge.from === key && edge.to !== key) {
      neighbours.add(edge.to);
    } else if (edge.to === key && edge.from !== key) {
      neighbours.add(edge.from);
    }
  }
  return neighbours;
}

export function findSimilarChanges(
  rootKey: string,
  nodes: GraphNode[],
  edges: Edge[],
  threshold: number = DEFAULT_SIMILARITY_THRESHOLD,
): SimilarChange[] {
  const rootNeighbours = neighbourKeys(rootKey, edges);
  const byKey = new Map(nodes.map((node) => [node.key, node]));
  const results: SimilarChange[] = [];

  for (const node of nodes) {
    if (node.key === rootKey || node.kind !== 'change' || !isClosed(node)) {
      continue;
    }

    const priorNeighbours = neighbourKeys(node.key, edges);
    const sharedNodes = [...rootNeighbours]
      .filter((key) => priorNeighbours.has(key))
      .sort((a, b) => a.localeCompare(b));
    if (sharedNodes.length === 0) {
      continue;
    }

    const hasMaterialSharedNode = sharedNodes.some((key) => {
      const shared = byKey.get(key);
      return shared?.kind === 'supplier' || shared?.kind === 'equipment' || shared?.kind === 'sop';
    });
    if (!hasMaterialSharedNode) {
      continue;
    }

    const union = new Set([...rootNeighbours, ...priorNeighbours]);
    const score = sharedNodes.length / union.size;
    if (score < threshold) {
      continue;
    }

    const outcomes = [...priorNeighbours]
      .map((key) => byKey.get(key))
      .filter(
        (candidate): candidate is GraphNode =>
          Boolean(candidate) && (candidate?.kind === 'capa' || candidate?.kind === 'deviation'),
      )
      .sort((a, b) => a.key.localeCompare(b.key));

    results.push({
      key: node.key,
      summary: node.summary,
      status: node.status,
      closedAt: node.closedAt,
      score: Math.round(score * 100) / 100,
      sharedNodes,
      outcomes,
    });
  }

  return results.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
}

function isClosed(node: GraphNode): boolean {
  if (node.closedAt) {
    return true;
  }
  return /closed|done|resolved|complete/i.test(node.status);
}
