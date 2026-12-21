import { describe, expect, it } from 'vitest';
import { buildImpactGraph } from '../src/engine/graph';
import type { Edge, GraphNode, Kind } from '../src/engine/types';

function node(key: string, kind: Kind): GraphNode {
  return {
    key,
    kind,
    summary: key,
    status: 'Open',
    source: 'fixture',
  };
}

function edge(from: string, to: string): Edge {
  return { from, to, linkType: 'relates to' };
}

describe('buildImpactGraph (REQ-001)', () => {
  it('handles cycles without looping forever', () => {
    const graph = buildImpactGraph({
      rootKey: 'A-1',
      nodes: [node('A-1', 'change'), node('B-1', 'sop'), node('C-1', 'sop')],
      edges: [edge('A-1', 'B-1'), edge('B-1', 'C-1'), edge('C-1', 'A-1')],
      maxDepth: 2,
    });

    expect(graph.nodes.map((item) => item.key)).toEqual(['A-1', 'B-1', 'C-1']);
    expect(graph.groups.documentation.map((item) => item.key)).toEqual(['B-1', 'C-1']);
    // C-1 is adjacent to the root through the closing edge, so BFS finds it at depth 1.
    expect(graph.depthByNode['C-1']).toBe(1);
  });

  it('stops at the depth cap', () => {
    const graph = buildImpactGraph({
      rootKey: 'A-1',
      nodes: [node('A-1', 'change'), node('B-1', 'sop'), node('C-1', 'sop'), node('D-1', 'sop')],
      edges: [edge('A-1', 'B-1'), edge('B-1', 'C-1'), edge('C-1', 'D-1')],
      maxDepth: 2,
    });

    expect(graph.nodes.map((item) => item.key)).toEqual(['A-1', 'B-1', 'C-1']);
    expect(graph.depthByNode['D-1']).toBeUndefined();
  });

  it('stops at the node cap and records truncation', () => {
    const graph = buildImpactGraph({
      rootKey: 'A-1',
      nodes: [
        node('A-1', 'change'),
        node('B-1', 'sop'),
        node('C-1', 'sop'),
        node('D-1', 'sop'),
        node('E-1', 'sop'),
      ],
      edges: [edge('A-1', 'B-1'), edge('A-1', 'C-1'), edge('A-1', 'D-1'), edge('A-1', 'E-1')],
      maxDepth: 2,
      maxNodes: 3,
    });

    expect(graph.nodes).toHaveLength(3);
    expect(graph.truncated).toBe(true);
  });

  it('puts unknown kinds in the unclassified bucket', () => {
    const graph = buildImpactGraph({
      rootKey: 'A-1',
      nodes: [node('A-1', 'change'), node('X-9', 'unclassified')],
      edges: [edge('A-1', 'X-9')],
    });

    expect(graph.unclassified.map((item) => item.key)).toEqual(['X-9']);
    expect(graph.groups.documentation).toEqual([]);
  });

  it('returns an empty graph when the root is missing', () => {
    const graph = buildImpactGraph({
      rootKey: 'A-1',
      nodes: [],
      edges: [],
    });

    expect(graph.missingRoot).toBe(true);
    expect(graph.nodes).toEqual([]);
    expect(graph.groups.risk).toEqual([]);
  });

  it('records links to issues that were not fetched', () => {
    const graph = buildImpactGraph({
      rootKey: 'A-1',
      nodes: [node('A-1', 'change'), node('B-1', 'sop')],
      edges: [edge('A-1', 'B-1'), edge('B-1', 'MISSING-7')],
    });

    expect(graph.inaccessible).toContain('MISSING-7');
  });

  it('ignores self links and sorts groups deterministically', () => {
    const graph = buildImpactGraph({
      rootKey: 'A-1',
      nodes: [node('A-1', 'change'), node('SOP-9', 'sop'), node('SOP-2', 'sop')],
      edges: [edge('A-1', 'A-1'), edge('A-1', 'SOP-9'), edge('A-1', 'SOP-2')],
    });

    expect(graph.groups.documentation.map((item) => item.key)).toEqual(['SOP-2', 'SOP-9']);
  });
});
