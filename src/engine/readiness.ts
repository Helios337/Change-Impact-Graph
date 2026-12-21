import type {
  BlindSpot,
  ImpactGraph,
  Readiness,
  ReadinessCheck,
  ReadinessStatus,
  SimilarChange,
} from './types';

export type ReadinessInput = {
  graph: ImpactGraph;
  blindSpots: BlindSpot[];
  silentLinks: BlindSpot[];
  history: SimilarChange[];
};

/**
 * Approval-readiness gate. It answers one question for the QA reviewer: is this
 * change ready to go to approval review, and if not, exactly what stands in the
 * way? It never approves anything; a human still reviews every assessment.
 *
 * Blockers: required categories without an assessment, and linked records that
 * nobody assessed. Warnings: open deviations on linked records, prior similar
 * changes that ended in a CAPA or deviation, and records the user cannot see.
 */
export function evaluateReadiness(input: ReadinessInput): Readiness {
  const openDeviations = input.graph.signals
    .filter((node) => node.kind === 'deviation' && /open/i.test(node.status))
    .map((node) => node.key)
    .sort((a, b) => a.localeCompare(b));
  const flaggedHistory = input.history.filter((prior) => prior.outcomes.length > 0);
  const hidden = input.graph.inaccessible;

  const checks: ReadinessCheck[] = [
    {
      id: 'coverage',
      label: 'Every required impact area is assessed',
      severity: 'blocker',
      passed: input.blindSpots.length === 0,
      detail:
        input.blindSpots.length === 0
          ? 'All required categories have an assessment with a rationale.'
          : `${input.blindSpots.length} required ${plural(input.blindSpots.length, 'area')} not assessed: ${input.blindSpots
              .map((gap) => gap.label)
              .join(', ')}.`,
      keys: input.blindSpots.map((gap) => gap.category),
    },
    {
      id: 'silent-links',
      label: 'Every linked record has been reviewed',
      severity: 'blocker',
      passed: input.silentLinks.length === 0,
      detail:
        input.silentLinks.length === 0
          ? 'No linked record sits in an unassessed category.'
          : `Linked but unassessed: ${input.silentLinks
              .flatMap((gap) => gap.linkedNodeKeys)
              .join(', ')}.`,
      keys: input.silentLinks.flatMap((gap) => gap.linkedNodeKeys),
    },
    {
      id: 'open-deviations',
      label: 'No open deviations on linked records',
      severity: 'warning',
      passed: openDeviations.length === 0,
      detail:
        openDeviations.length === 0
          ? 'No open deviation is linked to the records this change touches.'
          : `Open ${plural(openDeviations.length, 'deviation')} on linked records: ${openDeviations.join(', ')}. Consider dispositioning before approval.`,
      keys: openDeviations,
    },
    {
      id: 'history',
      label: 'Lessons from similar changes are addressed',
      severity: 'warning',
      passed: flaggedHistory.length === 0,
      detail:
        flaggedHistory.length === 0
          ? 'No similar prior change ended in a deviation or CAPA.'
          : flaggedHistory
              .map(
                (prior) =>
                  `${prior.key} led to ${prior.outcomes.map((outcome) => outcome.key).join(', ')}`,
              )
              .join('; ') + '. Confirm the risk assessment covers the same failure mode.',
      keys: flaggedHistory.flatMap((prior) => [prior.key, ...prior.outcomes.map((o) => o.key)]),
    },
    {
      id: 'visibility',
      label: 'The full impact graph is visible',
      severity: 'warning',
      passed: hidden.length === 0 && !input.graph.truncated,
      detail:
        hidden.length > 0
          ? `${hidden.length} linked ${plural(hidden.length, 'record')} could not be read: ${hidden.join(', ')}.`
          : input.graph.truncated
            ? 'The graph hit the node cap, so some linked records are not shown.'
            : 'Every linked record within depth 3 was read.',
      keys: hidden,
    },
  ];

  const status = readinessStatus(checks);
  const passed = checks.filter((check) => check.passed).length;
  return {
    status,
    headline: headline(status, checks),
    passed,
    total: checks.length,
    checks,
  };
}

export function readinessStatus(checks: ReadinessCheck[]): ReadinessStatus {
  if (checks.some((check) => !check.passed && check.severity === 'blocker')) {
    return 'blocked';
  }
  if (checks.some((check) => !check.passed)) {
    return 'attention';
  }
  return 'ready';
}

export const READINESS_LABEL: Record<ReadinessStatus, string> = {
  ready: 'Ready for approval review',
  attention: 'Needs attention',
  blocked: 'Not ready for approval',
};

function headline(status: ReadinessStatus, checks: ReadinessCheck[]): string {
  const blockers = checks.filter((check) => !check.passed && check.severity === 'blocker').length;
  const warnings = checks.filter((check) => !check.passed && check.severity === 'warning').length;
  if (status === 'ready') {
    return 'All gates pass. A qualified reviewer can now review the assessment.';
  }
  const parts = [
    blockers > 0 ? `${blockers} ${plural(blockers, 'blocker')}` : '',
    warnings > 0 ? `${warnings} ${plural(warnings, 'warning')}` : '',
  ].filter(Boolean);
  return `${parts.join(' and ')} before approval review.`;
}

function plural(count: number, word: string): string {
  return count === 1 ? word : `${word}s`;
}
