import {
  CATEGORY_META,
  CATEGORY_ORDER,
  requiredBecause,
  requiredCategories,
} from './categories';
import { evaluateReadiness } from './readiness';
import type {
  Analysis,
  Assessment,
  BlindSpot,
  CategoryAnalysis,
  ChangeType,
  ImpactGraph,
  RiskAssessment,
  RiskBand,
  SimilarChange,
} from './types';

export type EvaluateInput = {
  changeType: ChangeType;
  graph: ImpactGraph;
  assessments: Assessment[];
  history: SimilarChange[];
};

export type Evaluation = Pick<
  Analysis,
  | 'requiredCategories'
  | 'categories'
  | 'coverage'
  | 'blindSpots'
  | 'silentLinks'
  | 'risk'
  | 'readiness'
>;

export function isCovered(assessment: Assessment | undefined): boolean {
  if (!assessment) {
    return false;
  }
  if (assessment.status === 'impacted') {
    return true;
  }
  if (assessment.status === 'not-impacted') {
    return assessment.rationale.trim().length > 0;
  }
  return false;
}

export function evaluateImpact(input: EvaluateInput): Evaluation {
  const required = requiredCategories(input.changeType);
  const byCategory = new Map(input.assessments.map((assessment) => [assessment.category, assessment]));

  const categories: CategoryAnalysis[] = CATEGORY_ORDER.map((category) => {
    const assessment = byCategory.get(category);
    const nodes = input.graph.groups[category] ?? [];
    const covered = isCovered(assessment);
    const isRequired = required.includes(category);
    const notAssessed = !assessment || assessment.status === 'not-assessed';
    return {
      category,
      label: CATEGORY_META[category].label,
      whyRequired: CATEGORY_META[category].whyRequired,
      required: isRequired,
      requiredBecause: requiredBecause(input.changeType, category),
      status: assessment?.status ?? 'not-assessed',
      covered,
      assessment,
      nodes,
      silentLink: isRequired && !covered && nodes.length > 0 && notAssessed,
    };
  });

  const blindSpots: BlindSpot[] = categories
    .filter((category) => category.required && !category.covered)
    .map((category) => ({
      category: category.category,
      label: category.label,
      whyRequired: category.whyRequired,
      reason:
        category.assessment?.status === 'not-impacted' ? 'missing-rationale' : 'not-assessed',
      hasLinkedRecord: category.nodes.length > 0,
      linkedNodeKeys: category.nodes.map((node) => node.key),
    }));

  const silentLinks = blindSpots.filter(
    (blindSpot) => blindSpot.hasLinkedRecord && blindSpot.reason === 'not-assessed',
  );
  const coveredCount = categories.filter((category) => category.required && category.covered).length;
  const total = required.length;

  const risk = computeRisk({
    silentLinks: silentLinks.length,
    uncoveredCategories: blindSpots.length,
    openDeviations: countOpenDeviations(input.graph),
    historyFlags: input.history.filter((prior) => prior.outcomes.length > 0).length,
  });

  return {
    requiredCategories: required,
    categories,
    coverage: {
      covered: coveredCount,
      total,
      percent: total === 0 ? 100 : Math.round((coveredCount / total) * 100),
    },
    blindSpots,
    silentLinks,
    risk,
    readiness: evaluateReadiness({
      graph: input.graph,
      blindSpots,
      silentLinks,
      history: input.history,
    }),
  };
}

export function countOpenDeviations(graph: ImpactGraph): number {
  return graph.signals.filter(
    (node) => node.kind === 'deviation' && node.status.toLowerCase().includes('open'),
  ).length;
}

export type RiskFactors = RiskAssessment['factors'];

/**
 * Transparent, deliberately simple scoring. Every number in the UI can be
 * traced back to one of these four factors.
 */
export function computeRisk(factors: RiskFactors): RiskAssessment {
  const capped = {
    silentLinks: Math.min(factors.silentLinks, 4),
    uncoveredCategories: Math.min(factors.uncoveredCategories, 5),
    openDeviations: Math.min(factors.openDeviations, 3),
    historyFlags: Math.min(factors.historyFlags, 2),
  };

  const score = Math.min(
    100,
    capped.silentLinks * 8 +
      capped.uncoveredCategories * 6 +
      capped.openDeviations * 5 +
      capped.historyFlags * 12,
  );

  let band: RiskBand = score >= 50 ? 'high' : score >= 25 ? 'medium' : 'low';
  if (band === 'low' && (factors.silentLinks > 0 || factors.uncoveredCategories > 0 || factors.historyFlags > 0)) {
    band = 'medium';
  }

  return {
    band,
    score,
    factors,
    formula:
      'min(100, 8 x silent links + 6 x uncovered required categories + 5 x open deviations on linked records + 12 x similar prior changes). Any silent link, gap or history flag raises the floor to Medium.',
  };
}
