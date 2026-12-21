import { evaluateImpact } from './rules';
import type { Analysis, Assessment } from './types';

/** Overlay saved assessments on the baseline, one entry per category. */
export function mergeAssessments(
  baseline: Assessment[],
  overrides: Assessment[],
): Assessment[] {
  const byCategory = new Map(baseline.map((assessment) => [assessment.category, assessment]));
  for (const assessment of overrides) {
    byCategory.set(assessment.category, assessment);
  }
  return [...byCategory.values()];
}

/**
 * Re-evaluate an existing analysis after one assessment changes. This keeps the
 * panel update instant and avoids re-fetching the graph.
 */
export function applyAssessment(analysis: Analysis, assessment: Assessment): Analysis {
  const assessments = mergeAssessments(analysis.assessments, [assessment]);
  const evaluation = evaluateImpact({
    changeType: analysis.change.changeType,
    graph: analysis.graph,
    assessments,
    history: analysis.history,
  });
  return { ...analysis, ...evaluation, assessments };
}
