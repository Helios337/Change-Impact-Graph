import { compactAnalysis } from '../engine/compact';
import { buildAssessmentDraft } from '../engine/draft';
import { compactPortfolio } from '../engine/portfolio';
import { getAnalysis } from '../forge/analysis';
import { getPortfolio } from '../forge/portfolio';
import { parseOptionalProjectKey, requireIssueKey } from '../forge/validation';

/**
 * Rovo action handlers. All are GET-only, read through the same engine as the
 * panel, and return compact payloads so the agent stays fast and grounded.
 */

type ActionPayload = {
  issueKey?: string;
  projectKey?: string;
  context?: {
    jira?: {
      issueKey?: string;
      projectKey?: string;
    };
  };
};

export async function getChangeImpact(payload: ActionPayload) {
  const analysis = await getAnalysis(actionIssueKey(payload), false, true);
  return compactAnalysis(analysis);
}

export async function getSimilarChanges(payload: ActionPayload) {
  const analysis = await getAnalysis(actionIssueKey(payload), false, true);
  return {
    issueKey: analysis.change.key,
    history: analysis.history.map((prior) => ({
      key: prior.key,
      summary: prior.summary,
      status: prior.status,
      score: prior.score,
      sharedNodes: prior.sharedNodes,
      outcomes: prior.outcomes.map((outcome) => ({
        key: outcome.key,
        kind: outcome.kind,
        summary: outcome.summary,
      })),
    })),
  };
}

export async function getAssessmentDraft(payload: ActionPayload) {
  const analysis = await getAnalysis(actionIssueKey(payload), false, true);
  return {
    issueKey: analysis.change.key,
    draft: buildAssessmentDraft(analysis),
    coverage: analysis.coverage,
    risk: analysis.risk,
    readiness: analysis.readiness,
    externalEvidence: analysis.externalEvidence ?? [],
    evidenceMeta: analysis.evidenceMeta,
    evidenceWarnings: analysis.evidenceWarnings ?? [],
  };
}

export async function getPortfolioOverview(payload: ActionPayload = {}) {
  const portfolio = await getPortfolio(false, true, parseOptionalProjectKey(payload.projectKey));
  return compactPortfolio(portfolio);
}

function actionIssueKey(payload: ActionPayload): string {
  return requireIssueKey(
    payload.issueKey ?? payload.context?.jira?.issueKey,
    'Provide a Jira issue key, for example CHG-101.',
  );
}
