import { changeTypeFromLabels, kindFromLabels } from '../engine/categories';
import type { ChangeType, Edge, GraphNode } from '../engine/types';

export type JiraIssueLink = {
  type?: { name?: string };
  inwardIssue?: { key?: string };
  outwardIssue?: { key?: string };
};

export type JiraIssue = {
  key: string;
  fields: {
    summary?: string;
    description?: unknown;
    status?: { name?: string };
    labels?: string[];
    resolutiondate?: string | null;
    issuelinks?: JiraIssueLink[];
    project?: { key?: string };
    issuetype?: { name?: string };
  };
};

export const JIRA_ISSUE_FIELDS =
  'summary,description,status,labels,issuelinks,resolutiondate,project,issuetype';

export function issueToNode(issue: JiraIssue): GraphNode {
  const labels = issue.fields.labels ?? [];
  return {
    key: issue.key,
    kind: kindFromLabels(labels),
    summary: issue.fields.summary ?? '(no summary)',
    description: adfToText(issue.fields.description),
    status: issue.fields.status?.name ?? 'Unknown',
    url: `/browse/${issue.key}`,
    source: 'jira',
    closedAt: issue.fields.resolutiondate ?? undefined,
    labels,
  };
}

/**
 * Jira descriptions are Atlassian Document Format, not plain text. Extract the
 * text nodes so evidence matching can use product names without adding scopes.
 */
export function adfToText(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(adfToText).filter(Boolean).join(' ');
  }
  if (value && typeof value === 'object') {
    const node = value as { text?: unknown; content?: unknown };
    if (typeof node.text === 'string') {
      return node.text;
    }
    if (Array.isArray(node.content)) {
      return node.content.map(adfToText).filter(Boolean).join(' ');
    }
  }
  return '';
}

/**
 * One edge per link direction. The graph engine dedupes and traverses both
 * directions, so adding only the edge on the fetched issue is enough.
 */
export function issueEdges(issue: JiraIssue): Edge[] {
  const edges: Edge[] = [];
  for (const link of issue.fields.issuelinks ?? []) {
    const linkType = link.type?.name ?? 'relates';
    if (link.outwardIssue?.key) {
      edges.push({ from: issue.key, to: link.outwardIssue.key, linkType });
    }
    if (link.inwardIssue?.key) {
      edges.push({ from: issue.key, to: link.inwardIssue.key, linkType });
    }
  }
  return edges;
}

export function isChangeIssue(issue: JiraIssue): boolean {
  return (issue.fields.labels ?? []).some((label) => label.trim().toLowerCase() === 'kind-change');
}

export function issueChangeType(issue: JiraIssue): ChangeType {
  return changeTypeFromLabels(issue.fields.labels);
}
