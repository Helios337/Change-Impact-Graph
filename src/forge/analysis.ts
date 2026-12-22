import { mergeAssessments } from '../engine/assess';
import type { Analysis } from '../engine/types';
import { getDemoAnalysis } from './demo';
import { getLiveAnalysis, IssueNotFoundError, NotAChangeIssueError } from './jira';
import { loadAssessments } from './store';

export async function getAnalysis(
  issueKey: string,
  demoMode: boolean,
  fallbackToDemo = false,
): Promise<Analysis> {
  if (demoMode) {
    const demo = getDemoAnalysis();
    const overrides = await loadAssessments(issueKey, true);
    return getDemoAnalysis(mergeAssessments(demo.assessments, overrides));
  }

  const overrides = await loadAssessments(issueKey, false);
  try {
    return await getLiveAnalysis(issueKey, overrides);
  } catch (error) {
    if (error instanceof NotAChangeIssueError) {
      return getDemoFallback(
        issueKey,
        `${issueKey} has no kind-change label, so demo data is shown. Add kind-change and a ctype-* label to use live data.`,
      );
    }
    if (fallbackToDemo && error instanceof IssueNotFoundError) {
      return getDemoFallback(
        issueKey,
        `Issue ${issueKey} was not available, so the CHG-101 demo scenario is shown.`,
      );
    }
    throw error;
  }
}

/** The reason is always the first note: the panel shows it when live data was asked for. */
async function getDemoFallback(issueKey: string, reason: string): Promise<Analysis> {
  const demo = getDemoAnalysis();
  const demoOverrides = await loadAssessments(issueKey, true);
  const analysis = getDemoAnalysis(mergeAssessments(demo.assessments, demoOverrides));
  return {
    ...analysis,
    notes: [reason, ...analysis.notes],
  };
}
