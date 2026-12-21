import api, { route } from '@forge/api';
import { buildPortfolio, type Portfolio } from '../engine/portfolio';
import type { Analysis } from '../engine/types';
import { getDemoPortfolioAnalyses } from './demo';
import { getLiveAnalysis } from './jira';
import { loadAssessments } from './store';

/** Keeps the page well inside the ~25 s budget of a user-invoked function. */
export const PORTFOLIO_MAX_CHANGES = 20;
const CONCURRENCY = 4;

export const PORTFOLIO_JQL =
  'labels = "kind-change" AND statusCategory != Done ORDER BY updated DESC';

/** projectKey is validated by the caller, so quoting it here is safe. */
export function portfolioJql(projectKey?: string): string {
  return projectKey ? `project = "${projectKey}" AND ${PORTFOLIO_JQL}` : PORTFOLIO_JQL;
}

export async function getPortfolio(
  demoMode: boolean,
  fallbackToDemo = true,
  projectKey?: string,
): Promise<Portfolio> {
  if (demoMode) {
    return demoPortfolio(['Demo portfolio. All change requests and records are synthetic.']);
  }

  const { keys, truncated } = await findOpenChangeKeys(portfolioJql(projectKey));
  if (keys.length === 0) {
    if (fallbackToDemo) {
      return demoPortfolio([
        `No open change requests labelled kind-change were found${projectKey ? ` in ${projectKey}` : ''}, so the demo portfolio is shown.`,
      ]);
    }
    return buildPortfolio({ mode: 'live', analyses: [], notes: ['No open change requests found.'] });
  }

  const notes: string[] = [
    'Live Jira data, read as the signed-in user.',
    `${keys.length} open change request(s) labelled kind-change.`,
  ];
  const results = await mapWithConcurrency(keys, CONCURRENCY, async (key) => {
    try {
      return await getLiveAnalysis(key, await loadAssessments(key, false));
    } catch (error) {
      notes.push(`${key} could not be analysed: ${error instanceof Error ? error.message : 'unknown error'}`);
      return null;
    }
  });
  if (truncated) {
    notes.push(`Showing the ${PORTFOLIO_MAX_CHANGES} most recently updated changes.`);
  }

  return buildPortfolio({
    mode: 'live',
    analyses: results.filter((analysis): analysis is Analysis => analysis !== null),
    notes,
    truncated,
  });
}

function demoPortfolio(notes: string[]): Portfolio {
  return buildPortfolio({
    mode: 'demo',
    analyses: getDemoPortfolioAnalyses(),
    notes: [...notes, 'The required-category matrix is a configurable heuristic, not regulatory advice.'],
  });
}

async function findOpenChangeKeys(jql: string): Promise<{ keys: string[]; truncated: boolean }> {
  const response = await api
    .asUser()
    .requestJira(
      route`/rest/api/3/search/jql?jql=${jql}&fields=key&maxResults=${PORTFOLIO_MAX_CHANGES + 1}`,
    );
  if (!response.ok) {
    throw new Error(`Jira search returned ${response.status} while listing change requests.`);
  }
  const data = (await response.json()) as { issues?: { key: string }[] };
  const keys = (data.issues ?? []).map((issue) => issue.key);
  return {
    keys: keys.slice(0, PORTFOLIO_MAX_CHANGES),
    truncated: keys.length > PORTFOLIO_MAX_CHANGES,
  };
}

/** Runs at most `limit` tasks at once and keeps the input order in the output. */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await task(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}
