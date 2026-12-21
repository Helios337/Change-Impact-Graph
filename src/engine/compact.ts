import type { Analysis } from './types';

/**
 * Compact Rovo/action payload. Pure so the same shape can be unit-tested
 * without loading the Forge runtime.
 */
export function compactAnalysis(analysis: Analysis) {
  return {
    issueKey: analysis.change.key,
    change: analysis.change,
    coverage: analysis.coverage,
    risk: analysis.risk,
    readiness: {
      status: analysis.readiness.status,
      headline: analysis.readiness.headline,
      failing: analysis.readiness.checks
        .filter((check) => !check.passed)
        .map((check) => ({ severity: check.severity, label: check.label, detail: check.detail })),
    },
    requiredCategories: analysis.requiredCategories,
    gaps: analysis.blindSpots.map((gap) => ({
      category: gap.category,
      label: gap.label,
      whyRequired: gap.whyRequired,
      reason: gap.reason,
      linkedNodeKeys: gap.linkedNodeKeys,
    })),
    silentLinks: analysis.silentLinks.map((gap) => ({
      category: gap.category,
      label: gap.label,
      linkedNodeKeys: gap.linkedNodeKeys,
    })),
    categories: analysis.categories
      .filter((category) => category.required || category.nodes.length > 0)
      .map((category) => ({
        category: category.category,
        label: category.label,
        required: category.required,
        status: category.status,
        covered: category.covered,
        silentLink: category.silentLink,
        rationale: category.assessment?.rationale ?? '',
        nodes: category.nodes.map((node) => ({
          key: node.key,
          summary: node.summary,
          status: node.status,
        })),
      })),
    history: analysis.history.map((prior) => ({
      key: prior.key,
      summary: prior.summary,
      score: prior.score,
      sharedNodes: prior.sharedNodes,
      outcomes: prior.outcomes.map((outcome) => ({
        key: outcome.key,
        kind: outcome.kind,
        summary: outcome.summary,
      })),
    })),
    notes: analysis.notes,
    externalEvidence: analysis.externalEvidence ?? [],
    evidenceMeta: analysis.evidenceMeta,
    evidenceWarnings: analysis.evidenceWarnings ?? [],
  };
}
