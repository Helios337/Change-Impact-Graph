import { describe, expect, it } from 'vitest';
import {
  issueChangeType,
  issueEdges,
  issueToNode,
  isChangeIssue,
  type JiraIssue,
} from '../src/forge/jiraMapping';

const issue: JiraIssue = {
  key: 'SOP-12',
  fields: {
    summary: 'Incoming sampling',
    status: { name: 'Effective' },
    labels: ['kind-sop'],
    resolutiondate: '2025-01-02T00:00:00.000Z',
    issuelinks: [
      { type: { name: 'Relates' }, outwardIssue: { key: 'EQ-4' } },
      { type: { name: 'Blocks' }, inwardIssue: { key: 'VAL-7' } },
    ],
    project: { key: 'CHG' },
    issuetype: { name: 'Task' },
  },
};

describe('jira mapping (REQ-001)', () => {
  it('maps labels, status and resolution date to a graph node', () => {
    const node = issueToNode(issue);
    expect(node).toMatchObject({
      key: 'SOP-12',
      kind: 'sop',
      summary: 'Incoming sampling',
      status: 'Effective',
      source: 'jira',
      url: '/browse/SOP-12',
      closedAt: '2025-01-02T00:00:00.000Z',
    });
  });

  it('keeps both link directions', () => {
    expect(issueEdges(issue)).toEqual([
      { from: 'SOP-12', to: 'EQ-4', linkType: 'Relates' },
      { from: 'SOP-12', to: 'VAL-7', linkType: 'Blocks' },
    ]);
  });

  it('recognises a change request and its change type', () => {
    const change: JiraIssue = {
      key: 'CHG-101',
      fields: { labels: ['kind-change', 'ctype-supplier'] },
    };
    expect(isChangeIssue(change)).toBe(true);
    expect(issueChangeType(change)).toBe('supplier');
    expect(isChangeIssue(issue)).toBe(false);
  });

  it('leaves unknown labels unclassified', () => {
    const unknown: JiraIssue = { key: 'ABC-1', fields: { labels: ['random'] } };
    expect(issueToNode(unknown).kind).toBe('unclassified');
    expect(issueChangeType(unknown)).toBe('unknown');
  });
});
