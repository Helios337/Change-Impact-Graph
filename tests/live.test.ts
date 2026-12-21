import { beforeEach, describe, expect, it, vi } from 'vitest';

const { requestJira } = vi.hoisted(() => ({ requestJira: vi.fn() }));

vi.mock('@forge/api', () => {
  const route = (strings: TemplateStringsArray, ...values: unknown[]) =>
    strings.reduce(
      (path, part, index) =>
        path + part + (index < values.length ? encodeURIComponent(String(values[index])) : ''),
      '',
    );
  return {
    default: { asUser: () => ({ requestJira }) },
    route,
  };
});

import { getLiveAnalysis, IssueNotFoundError, NotAChangeIssueError } from '../src/forge/jira';
import type { JiraIssue } from '../src/forge/jiraMapping';

const root: JiraIssue = {
  key: 'CHG-101',
  fields: {
    summary: 'Supplier change',
    status: { name: 'In review' },
    labels: ['kind-change', 'ctype-supplier'],
    project: { key: 'CHG' },
    issuetype: { name: 'Task' },
    issuelinks: [
      { type: { name: 'Relates' }, outwardIssue: { key: 'SUP-1' } },
      { type: { name: 'Relates' }, outwardIssue: { key: 'STB-3' } },
      { type: { name: 'Relates' }, outwardIssue: { key: 'SOP-12' } },
      { type: { name: 'Relates' }, outwardIssue: { key: 'DEV-22' } },
    ],
  },
};

const children: JiraIssue[] = [
  {
    key: 'SUP-1',
    fields: {
      summary: 'Supplier A',
      status: { name: 'Approved' },
      labels: ['kind-supplier'],
      issuelinks: [
        { type: { name: 'Relates' }, outwardIssue: { key: 'CHG-077' } },
        { type: { name: 'Relates' }, outwardIssue: { key: 'SOP-12' } },
      ],
    },
  },
  {
    key: 'STB-3',
    fields: { summary: 'Stability study', status: { name: 'In progress' }, labels: ['kind-stability'] },
  },
  {
    key: 'SOP-12',
    fields: { summary: 'Sampling SOP', status: { name: 'Effective' }, labels: ['kind-sop'] },
  },
  {
    key: 'DEV-22',
    fields: { summary: 'Late CoA', status: { name: 'Open' }, labels: ['kind-deviation'] },
  },
  {
    key: 'CHG-077',
    fields: {
      summary: 'Prior supplier change',
      status: { name: 'Closed' },
      labels: ['kind-change', 'ctype-supplier'],
      resolutiondate: '2025-06-12T00:00:00.000Z',
      issuelinks: [
        { type: { name: 'Relates' }, outwardIssue: { key: 'CAPA-14' } },
        { type: { name: 'Relates' }, outwardIssue: { key: 'SUP-1' } },
        { type: { name: 'Relates' }, outwardIssue: { key: 'SOP-12' } },
      ],
    },
  },
  {
    key: 'CAPA-14',
    fields: { summary: 'Particle size OOS', status: { name: 'Closed' }, labels: ['kind-capa'] },
  },
];

beforeEach(() => {
  requestJira.mockReset();
  requestJira.mockImplementation(async (path: string) => {
    if (path.includes('/issue/CHG-101')) {
      return new Response(JSON.stringify(root), { status: 200 });
    }
    if (path.includes('/search/jql')) {
      return new Response(JSON.stringify({ issues: children, isLast: true }), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  });
});

describe('live Jira traversal (REQ-001, REQ-005)', () => {
  it('fetches the root, batches links, groups records and finds history', async () => {
    const analysis = await getLiveAnalysis('CHG-101', []);
    expect(analysis.mode).toBe('live');
    expect(analysis.change.key).toBe('CHG-101');
    expect(analysis.graph.groups.supplier.map((node) => node.key)).toContain('SUP-1');
    expect(analysis.graph.groups.stability.map((node) => node.key)).toContain('STB-3');
    expect(analysis.graph.signals.map((node) => node.key)).toEqual(['CAPA-14', 'DEV-22']);
    expect(analysis.history[0]?.key).toBe('CHG-077');
    expect(analysis.history[0]?.outcomes.map((node) => node.key)).toEqual(['CAPA-14']);
    expect(analysis.blindSpots.map((gap) => gap.category)).toContain('stability');
  });

  it('fails when the root is missing', async () => {
    requestJira.mockResolvedValueOnce(new Response('{}', { status: 404 }));
    await expect(getLiveAnalysis('CHG-999', [])).rejects.toBeInstanceOf(IssueNotFoundError);
  });

  it('refuses to treat a normal issue as a change request', async () => {
    requestJira.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          key: 'OPS-1',
          fields: { summary: 'Normal issue', labels: ['kind-sop'] },
        }),
        { status: 200 },
      ),
    );
    await expect(getLiveAnalysis('OPS-1', [])).rejects.toBeInstanceOf(NotAChangeIssueError);
  });
});
