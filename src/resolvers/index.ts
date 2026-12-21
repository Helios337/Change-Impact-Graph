import Resolver from '@forge/resolver';
import type { Assessment } from '../engine/types';
import { getAnalysis } from '../forge/analysis';
import { getPortfolio } from '../forge/portfolio';
import { persistAssessment } from '../forge/store';
import { createFollowUpTasks } from '../forge/tasks';
import {
  parseCategories,
  parseCategory,
  parseOptionalText,
  parseRationale,
  parseStatus,
  requireIssueKey,
} from '../forge/validation';

/**
 * Custom UI resolvers. Each one validates input, delegates to an adapter in
 * src/forge, and returns plain JSON. Business rules live in src/engine.
 */

type ResolverRequest = {
  payload?: Record<string, unknown>;
  context?: {
    extension?: { issue?: { key?: string } };
    accountId?: string;
  };
};

const resolver = new Resolver();

resolver.define('getImpact', async (req) => {
  const request = req as unknown as ResolverRequest;
  return getAnalysis(panelIssueKey(request), Boolean(request.payload?.demoMode));
});

resolver.define('saveAssessment', async (req) => {
  const request = req as unknown as ResolverRequest;
  const issueKey = panelIssueKey(request);
  const status = parseStatus(request.payload?.status);
  const assessment: Assessment = {
    category: parseCategory(request.payload?.category),
    status,
    rationale: parseRationale(status, request.payload?.rationale),
    owner: parseOptionalText(request.payload?.owner),
    updatedBy: request.context?.accountId ?? 'current user',
    updatedAt: new Date().toISOString(),
  };

  await persistAssessment(issueKey, Boolean(request.payload?.demoMode), assessment);
  return assessment;
});

resolver.define('createFollowUpTasks', async (req) => {
  const request = req as unknown as ResolverRequest;
  return createFollowUpTasks(
    panelIssueKey(request),
    parseCategories(request.payload?.categories),
  );
});

resolver.define('getPortfolio', async (req) => {
  const request = req as unknown as ResolverRequest;
  return getPortfolio(Boolean(request.payload?.demoMode));
});

export const handler = resolver.getDefinitions();

function panelIssueKey(request: ResolverRequest): string {
  return requireIssueKey(
    request.payload?.issueKey ?? request.context?.extension?.issue?.key,
    'Open this panel from a Jira issue to load the impact map.',
  );
}
