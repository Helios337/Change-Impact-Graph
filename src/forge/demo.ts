import demo from '../fixtures/demoGraph.json';
import { analyzeScenario } from '../engine/analyze';
import type {
  Analysis,
  Assessment,
  ChangeType,
  Edge,
  GraphNode,
} from '../engine/types';
import { getEvidenceSnapshot, type EvidenceSnapshot } from './evidence';

export function getDemoAnalysis(
  assessments?: Assessment[],
  evidence: EvidenceSnapshot = getEvidenceSnapshot(),
): Analysis {
  return analyzeScenario({
    rootKey: demo.rootKey,
    changeType: demo.changeType as ChangeType,
    nodes: demo.nodes as unknown as GraphNode[],
    edges: demo.edges as Edge[],
    assessments: assessments ?? (demo.assessments as Assessment[]),
    maxDepth: 3,
    mode: 'demo',
    evidenceRecords: evidence.records,
    evidenceMeta: evidence.meta,
    evidenceWarnings: evidence.warnings,
    notes: [
      'Demo scenario CHG-101. All records and outcomes are synthetic.',
      'The required-category matrix is a configurable heuristic, not regulatory advice.',
      ...evidence.notes,
    ],
  });
}
