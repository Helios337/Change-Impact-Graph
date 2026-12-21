import { changeTypeLabel } from './categories';
import { matchEvidenceWithWarnings } from './evidence';
import { buildImpactGraph } from './graph';
import { evaluateImpact } from './rules';
import { findSimilarChanges } from './similar';
import type {
  Analysis,
  Assessment,
  ChangeType,
  Edge,
  EvidenceRecord,
  EvidenceSnapshotMeta,
  ExternalEvidence,
  GraphNode,
} from './types';

export type ScenarioInput = {
  rootKey: string;
  changeType: ChangeType;
  nodes: GraphNode[];
  edges: Edge[];
  assessments: Assessment[];
  maxDepth?: number;
  maxNodes?: number;
  mode?: 'demo' | 'live';
  notes?: string[];
  evidenceRecords?: EvidenceRecord[];
  evidenceMeta?: EvidenceSnapshotMeta;
  evidenceWarnings?: string[];
};

export function analyzeScenario(input: ScenarioInput): Analysis {
  const graph = buildImpactGraph({
    rootKey: input.rootKey,
    nodes: input.nodes,
    edges: input.edges,
    maxDepth: input.maxDepth,
    maxNodes: input.maxNodes,
  });

  const root =
    graph.nodes.find((node) => node.key === input.rootKey) ??
    input.nodes.find((node) => node.key === input.rootKey);

  const change = root ?? {
    key: input.rootKey,
    kind: 'change' as const,
    summary: 'Change request',
    status: 'Unknown',
    source: 'fixture' as const,
  };

  const history = findSimilarChanges(input.rootKey, input.nodes, input.edges);
  const evaluation = evaluateImpact({
    changeType: input.changeType,
    graph,
    assessments: input.assessments,
    history,
  });

  const notes = [...(input.notes ?? [])];
  let externalEvidence: ExternalEvidence[] | undefined;
  const evidenceWarnings = [...(input.evidenceWarnings ?? [])];
  if (input.evidenceRecords) {
    try {
      const matched = matchEvidenceWithWarnings({
        change,
        nodes: graph.nodes,
        records: input.evidenceRecords,
        fetchedAt: input.evidenceMeta?.retrievedAt ?? 'unknown',
        depthByNode: graph.depthByNode,
      });
      externalEvidence = matched.matches;
      evidenceWarnings.push(...matched.warnings);
    } catch {
      externalEvidence = [];
      evidenceWarnings.push('Public evidence could not be matched.');
    }
  }
  if (evidenceWarnings.length > 0) {
    notes.push(
      `Public evidence snapshot has ${evidenceWarnings.length} warning(s). The Jira analysis is unchanged.`,
    );
  }

  return {
    mode: input.mode ?? 'demo',
    change: {
      key: change.key,
      summary: change.summary,
      description: change.description,
      status: change.status,
      changeType: input.changeType,
      changeTypeLabel: changeTypeLabel(input.changeType),
      url: change.url,
    },
    graph,
    ...evaluation,
    history,
    assessments: input.assessments,
    notes,
    externalEvidence,
    evidenceMeta: input.evidenceMeta,
    evidenceWarnings,
  };
}
