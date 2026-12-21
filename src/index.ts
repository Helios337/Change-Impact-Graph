import Resolver from '@forge/resolver';
import { CATEGORY_ORDER } from './engine/categories';
import { compactAnalysis } from './engine/compact';
import { buildAssessmentDraft } from './engine/draft';
import type { Assessment, AssessmentStatus, Category } from './engine/types';
import { getAnalysis } from './forge/analysis';
import { persistAssessment } from './forge/store';
import { createFollowUpTasks } from './forge/tasks';

const resolver = new Resolver();

type ResolverRequest = {
  payload?: {
    issueKey?: string;
    demoMode?: boolean;
    category?: string;
    status?: string;
    rationale?: string;
    owner?: string;
    categories?: string[];
  };
  context?: {
    extension?: {
      issue?: {
        key?: string;
      };
    };
    accountId?: string;
  };
};

type ActionPayload = {
  issueKey?: string;
  context?: {
    jira?: {
      issueKey?: string;
      projectKey?: string;
    };
  };
};

resolver.define('getImpact', async (req) => {
  const request = req as unknown as ResolverRequest;
  const issueKey = resolveIssueKey(request);
  return getAnalysis(issueKey, Boolean(request.payload?.demoMode));
});

resolver.define('saveAssessment', async (req) => {
  const request = req as unknown as ResolverRequest;
  const issueKey = resolveIssueKey(request);
  const category = parseCategory(request.payload?.category);
  const status = parseStatus(request.payload?.status);
  const rationale = (request.payload?.rationale ?? '').trim();

  if (status === 'not-impacted' && rationale.length === 0) {
    throw new Error('A rationale is required when a category is not impacted.');
  }

  const assessment: Assessment = {
    category,
    status,
    rationale,
    owner: request.payload?.owner?.trim() || undefined,
    updatedBy: request.context?.accountId ?? 'current user',
    updatedAt: new Date().toISOString(),
  };

  await persistAssessment(issueKey, Boolean(request.payload?.demoMode), assessment);
  return assessment;
});

resolver.define('createFollowUpTasks', async (req) => {
  const request = req as unknown as ResolverRequest;
  const issueKey = resolveIssueKey(request);
  const categories = [
    ...new Set((request.payload?.categories ?? []).map((category) => parseCategory(category))),
  ];
  if (categories.length === 0) {
    throw new Error('Select at least one category.');
  }
  return createFollowUpTasks(issueKey, categories);
});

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
    externalEvidence: analysis.externalEvidence ?? [],
    evidenceMeta: analysis.evidenceMeta,
    evidenceWarnings: analysis.evidenceWarnings ?? [],
  };
}

export const handler = resolver.getDefinitions();

function resolveIssueKey(request: ResolverRequest): string {
  const issueKey =
    request.payload?.issueKey ?? request.context?.extension?.issue?.key;
  if (!issueKey || !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
    throw new Error('Open this panel from a Jira issue to load the impact map.');
  }
  return issueKey;
}

function actionIssueKey(payload: ActionPayload): string {
  const issueKey = payload.issueKey ?? payload.context?.jira?.issueKey;
  if (!issueKey || !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) {
    throw new Error('Provide a Jira issue key, for example CHG-101.');
  }
  return issueKey;
}

function parseCategory(value: string | undefined): Category {
  if (!value || !CATEGORY_ORDER.includes(value as Category)) {
    throw new Error('Unknown impact category.');
  }
  return value as Category;
}

function parseStatus(value: string | undefined): AssessmentStatus {
  if (value !== 'impacted' && value !== 'not-impacted') {
    throw new Error('Assessment status must be impacted or not-impacted.');
  }
  return value;
}
