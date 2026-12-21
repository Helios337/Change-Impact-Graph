import api, { route } from '@forge/api';
import { analyzeScenario } from '../engine/analyze';
import type { Analysis, Assessment, Edge, GraphNode } from '../engine/types';
import { getEvidenceSnapshot, type EvidenceSnapshot } from './evidence';
import {
  issueEdges,
  issueToNode,
  isChangeIssue,
  issueChangeType,
  JIRA_ISSUE_FIELDS,
  type JiraIssue,
} from './jiraMapping';

export const LIVE_MAX_DEPTH = 3;
export const LIVE_MAX_NODES = 150;
const BATCH_SIZE = 50;

export class NotAChangeIssueError extends Error {
  constructor(public readonly issueKey: string) {
    super(`Issue ${issueKey} has no kind-change label.`);
    this.name = 'NotAChangeIssueError';
  }
}

export class IssueNotFoundError extends Error {
  constructor(public readonly issueKey: string) {
    super(`Issue ${issueKey} was not found or you do not have permission to view it.`);
    this.name = 'IssueNotFoundError';
  }
}

export async function getLiveAnalysis(
  issueKey: string,
  assessments: Assessment[],
  evidence: EvidenceSnapshot = getEvidenceSnapshot(),
): Promise<Analysis> {
  const root = await fetchIssue(issueKey);
  if (!root) {
    throw new IssueNotFoundError(issueKey);
  }
  if (!isChangeIssue(root)) {
    throw new NotAChangeIssueError(issueKey);
  }

  const issueByKey = new Map<string, JiraIssue>([[root.key, root]]);
  const nodeByKey = new Map<string, GraphNode>([[root.key, issueToNode(root)]]);
  const edges: Edge[] = [];
  let frontier = [root.key];

  for (let depth = 0; depth < LIVE_MAX_DEPTH; depth += 1) {
    if (frontier.length === 0 || nodeByKey.size >= LIVE_MAX_NODES) {
      break;
    }

    const nextKeys = new Set<string>();
    for (const key of frontier) {
      const issue = issueByKey.get(key);
      if (!issue) {
        continue;
      }
      for (const edge of issueEdges(issue)) {
        edges.push(edge);
        if (!nodeByKey.has(edge.to) && edge.to !== root.key) {
          nextKeys.add(edge.to);
        }
      }
    }

    const room = LIVE_MAX_NODES - nodeByKey.size;
    const toFetch = [...nextKeys]
      .filter((key) => !issueByKey.has(key))
      .slice(0, Math.max(0, room));
    if (toFetch.length === 0) {
      break;
    }

    const fetched = await fetchIssues(toFetch);
    for (const issue of fetched) {
      issueByKey.set(issue.key, issue);
      nodeByKey.set(issue.key, issueToNode(issue));
    }
    frontier = fetched.map((issue) => issue.key);
  }

  const analysis = analyzeScenario({
    rootKey: root.key,
    changeType: issueChangeType(root),
    nodes: [...nodeByKey.values()],
    edges,
    assessments,
    maxDepth: LIVE_MAX_DEPTH,
    maxNodes: LIVE_MAX_NODES,
    mode: 'live',
    evidenceRecords: evidence.records,
    evidenceMeta: evidence.meta,
    evidenceWarnings: evidence.warnings,
    notes: [
      'Live Jira data, read as the signed-in user.',
      `${nodeByKey.size} issues fetched, depth ${LIVE_MAX_DEPTH}, cap ${LIVE_MAX_NODES}.`,
      'The required-category matrix is a configurable heuristic, not regulatory advice.',
      ...evidence.notes,
    ],
  });

  if (analysis.graph.inaccessible.length > 0) {
    analysis.notes.push(
      `${analysis.graph.inaccessible.length} linked issue(s) could not be read. Ask the user to check permissions.`,
    );
  }
  if (analysis.graph.truncated) {
    analysis.notes.push('The graph hit the node cap. Some linked records are not shown.');
  }

  return analysis;
}

async function fetchIssue(key: string): Promise<JiraIssue | null> {
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${key}?fields=${JIRA_ISSUE_FIELDS}`);
  if (response.status === 403 || response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Jira returned ${response.status} while reading ${key}.`);
  }
  return (await response.json()) as JiraIssue;
}

async function fetchIssues(keys: string[]): Promise<JiraIssue[]> {
  const issues: JiraIssue[] = [];

  for (let offset = 0; offset < keys.length; offset += BATCH_SIZE) {
    const batch = keys.slice(offset, offset + BATCH_SIZE);
    const jql = `issue in (${batch.join(',')})`;
    let nextPageToken: string | undefined;

    do {
      const path = nextPageToken
        ? route`/rest/api/3/search/jql?jql=${jql}&fields=${JIRA_ISSUE_FIELDS}&maxResults=50&nextPageToken=${nextPageToken}`
        : route`/rest/api/3/search/jql?jql=${jql}&fields=${JIRA_ISSUE_FIELDS}&maxResults=50`;
      const response = await api.asUser().requestJira(path);
      if (!response.ok) {
        throw new Error(`Jira search returned ${response.status}.`);
      }
      const data = (await response.json()) as {
        issues?: JiraIssue[];
        nextPageToken?: string;
        isLast?: boolean;
      };
      issues.push(...(data.issues ?? []));
      nextPageToken = data.isLast ? undefined : data.nextPageToken;
    } while (nextPageToken);
  }

  return issues;
}
