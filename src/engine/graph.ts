import { CATEGORY_ORDER, categoryForKind } from './categories';
import type { Category, Edge, GraphNode, ImpactGraph } from './types';

export const DEFAULT_MAX_DEPTH = 2;
export const DEFAULT_MAX_NODES = 150;

export type BuildGraphInput = {
  rootKey: string;
  nodes: GraphNode[];
  edges: Edge[];
  maxDepth?: number;
  maxNodes?: number;
};

/**
 * Deterministic breadth-first traversal over Jira issue links.
 *
 * Pure function: the Forge layer is responsible for fetching the nodes and
 * edges (in batches) before calling this.
 */
export function buildImpactGraph(input: BuildGraphInput): ImpactGraph {
  const maxDepth = input.maxDepth ?? DEFAULT_MAX_DEPTH;
  const maxNodes = input.maxNodes ?? DEFAULT_MAX_NODES;
  const nodeByKey = new Map(input.nodes.map((node) => [node.key, node]));
  const groups = emptyGroups();

  if (!nodeByKey.has(input.rootKey)) {
    return {
      rootKey: input.rootKey,
      nodes: [],
      edges: [],
      groups,
      signals: [],
      unclassified: [],
      depthByNode: {},
      inaccessible: [],
      truncated: false,
      missingRoot: true,
    };
  }

  const adjacency = buildAdjacency(input.edges);
  const depth = new Map<string, number>([[input.rootKey, 0]]);
  const queue: string[] = [input.rootKey];
  const inaccessible = new Set<string>();
  let head = 0;
  let truncated = false;

  while (head < queue.length) {
    const key = queue[head++];
    const currentDepth = depth.get(key) ?? 0;
    if (currentDepth >= maxDepth) {
      continue;
    }

    for (const neighbour of adjacency.get(key) ?? []) {
      if (depth.has(neighbour)) {
        continue;
      }
      if (depth.size >= maxNodes) {
        truncated = true;
        continue;
      }
      if (!nodeByKey.has(neighbour)) {
        inaccessible.add(neighbour);
        continue;
      }
      depth.set(neighbour, currentDepth + 1);
      queue.push(neighbour);
    }
  }

  const visitedNodes = [...depth.keys()]
    .map((key) => nodeByKey.get(key))
    .filter((node): node is GraphNode => Boolean(node))
    .sort((a, b) => a.key.localeCompare(b.key));

  const visited = new Set(visitedNodes.map((node) => node.key));

  for (const node of visitedNodes) {
    if (node.key === input.rootKey || node.kind === 'change') {
      continue;
    }
    if (node.kind === 'deviation' || node.kind === 'capa') {
      continue;
    }
    const category = categoryForKind(node.kind);
    if (category) {
      groups[category].push(node);
    }
  }

  // Deterministic group ordering.
  for (const category of CATEGORY_ORDER) {
    groups[category].sort((a, b) => a.key.localeCompare(b.key));
  }

  const signals = visitedNodes
    .filter((node) => node.kind === 'deviation' || node.kind === 'capa')
    .sort((a, b) => a.key.localeCompare(b.key));

  const unclassified = visitedNodes
    .filter((node) => node.key !== input.rootKey && node.kind === 'unclassified')
    .sort((a, b) => a.key.localeCompare(b.key));

  const edges = dedupeEdges(
    input.edges.filter((edge) => visited.has(edge.from) && visited.has(edge.to)),
  ).sort(
    (a, b) =>
      a.from.localeCompare(b.from) ||
      a.to.localeCompare(b.to) ||
      a.linkType.localeCompare(b.linkType),
  );

  const depthByNode: Record<string, number> = {};
  for (const key of [...visited].sort((a, b) => a.localeCompare(b))) {
    depthByNode[key] = depth.get(key) ?? 0;
  }

  const inaccessibleKeys = new Set([
    ...inaccessible,
    ...missingNeighbours(
      input.edges.filter((edge) => visited.has(edge.from) || visited.has(edge.to)),
      nodeByKey,
    ),
  ]);

  return {
    rootKey: input.rootKey,
    nodes: visitedNodes,
    edges,
    groups,
    signals,
    unclassified,
    depthByNode,
    inaccessible: [...inaccessibleKeys].sort((a, b) => a.localeCompare(b)),
    truncated,
    missingRoot: false,
  };
}

function emptyGroups(): Record<Category, GraphNode[]> {
  const groups = {} as Record<Category, GraphNode[]>;
  for (const category of CATEGORY_ORDER) {
    groups[category] = [];
  }
  return groups;
}

function buildAdjacency(edges: Edge[]): Map<string, Set<string>> {
  const adjacency = new Map<string, Set<string>>();
  for (const edge of edges) {
    if (!edge.from || !edge.to || edge.from === edge.to) {
      continue;
    }
    addNeighbour(adjacency, edge.from, edge.to);
    addNeighbour(adjacency, edge.to, edge.from);
  }
  return adjacency;
}

function addNeighbour(adjacency: Map<string, Set<string>>, from: string, to: string): void {
  const existing = adjacency.get(from);
  if (existing) {
    existing.add(to);
    return;
  }
  adjacency.set(from, new Set([to]));
}

function dedupeEdges(edges: Edge[]): Edge[] {
  const seen = new Set<string>();
  const result: Edge[] = [];
  for (const edge of edges) {
    const signature = `${edge.from}\u0000${edge.to}\u0000${edge.linkType}`;
    if (seen.has(signature)) {
      continue;
    }
    seen.add(signature);
    result.push(edge);
  }
  return result;
}

function missingNeighbours(edges: Edge[], nodeByKey: Map<string, GraphNode>): string[] {
  const missing = new Set<string>();
  for (const edge of edges) {
    if (!nodeByKey.has(edge.from)) {
      missing.add(edge.from);
    }
    if (!nodeByKey.has(edge.to)) {
      missing.add(edge.to);
    }
  }
  return [...missing];
}
