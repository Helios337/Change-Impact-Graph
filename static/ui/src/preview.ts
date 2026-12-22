import demo from '@fixtures/demoGraph.json';
import snapshot from '@fixtures/openfdaSnapshot.json';
import { analyzeScenario } from '@engine/analyze';
import { buildPortfolio, type Portfolio } from '@engine/portfolio';
import type { Analysis, Assessment, ChangeType, Edge, GraphNode } from '@engine/types';
import { getDemoPortfolioAnalyses } from '../../../src/forge/demo';
import { normalizeEvidenceSnapshot } from '../../../src/forge/evidence';

/**
 * Local visual preview only. Forge never serves this unless the panel URL has
 * ?preview=1, and the dynamic import keeps it out of the first paint.
 */
const includeEvidence =
  new URLSearchParams(window.location.search).get('evidence') !== 'none';
const evidence = normalizeEvidenceSnapshot(snapshot);

export const previewAnalysis: Analysis = analyzeScenario({
  rootKey: demo.rootKey,
  changeType: demo.changeType as ChangeType,
  nodes: demo.nodes as unknown as GraphNode[],
  edges: demo.edges as Edge[],
  assessments: demo.assessments as Assessment[],
  maxDepth: 3,
  mode: 'demo',
  evidenceRecords: includeEvidence ? evidence.records : [],
  evidenceMeta: evidence.meta,
  evidenceWarnings: includeEvidence ? evidence.warnings : [],
  notes: [
    'Browser preview of the CHG-101 fixture.',
    includeEvidence
      ? 'Public FDA evidence is a checked-in snapshot, not live data.'
      : 'Public evidence is disabled for this preview.',
  ],
});

/** Local preview of the portfolio global page (?preview=1&view=portfolio). */
export const previewPortfolio: Portfolio = buildPortfolio({
  mode: 'demo',
  analyses: getDemoPortfolioAnalyses(evidence),
  notes: ['Browser preview of the synthetic portfolio.'],
});
