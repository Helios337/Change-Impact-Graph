import { beforeEach, describe, expect, it, vi } from 'vitest';

const { requestJira, kvsGet } = vi.hoisted(() => ({ requestJira: vi.fn(), kvsGet: vi.fn() }));

vi.mock('@forge/api', () => {
  const route = (strings: TemplateStringsArray, ...values: unknown[]) =>
    strings.reduce(
      (path, part, index) =>
        path + part + (index < values.length ? encodeURIComponent(String(values[index])) : ''),
      '',
    );
  return { default: { asUser: () => ({ requestJira }) }, route };
});

vi.mock('@forge/kvs', () => ({ kvs: { get: kvsGet, set: vi.fn() } }));

import {
  getPortfolio,
  mapWithConcurrency,
  PORTFOLIO_MAX_CHANGES,
  portfolioJql,
} from '../src/forge/portfolio';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function change(key: string, links: string[]) {
  return {
    key,
    fields: {
      summary: `Change ${key}`,
      status: { name: 'In review' },
      labels: ['kind-change', 'ctype-document'],
      issuelinks: links.map((to) => ({ type: { name: 'Relates' }, outwardIssue: { key: to } })),
    },
  };
}

const sop = {
  key: 'SOP-1',
  fields: { summary: 'Shared SOP', status: { name: 'Effective' }, labels: ['kind-sop'] },
};

beforeEach(() => {
  requestJira.mockReset();
  kvsGet.mockReset();
  kvsGet.mockResolvedValue(undefined);
});

describe('live portfolio (REQ-010, REQ-014)', () => {
  it('lists open changes with one JQL query and analyses each', async () => {
    requestJira.mockImplementation(async (path: string) => {
      if (path.includes('fields=key&')) {
        return json({ issues: [{ key: 'CHG-1' }, { key: 'CHG-2' }] });
      }
      if (path.includes('/issue/CHG-1')) return json(change('CHG-1', ['SOP-1']));
      if (path.includes('/issue/CHG-2')) return json(change('CHG-2', ['SOP-1']));
      if (path.includes('/search/jql')) return json({ issues: [sop], isLast: true });
      return json({}, 404);
    });

    const portfolio = await getPortfolio(false);
    expect(portfolio.mode).toBe('live');
    expect(portfolio.rows.map((row) => row.key).sort()).toEqual(['CHG-1', 'CHG-2']);
    expect(portfolio.collisions).toEqual([
      { key: 'SOP-1', summary: 'Shared SOP', kind: 'sop', changeKeys: ['CHG-1', 'CHG-2'] },
    ]);
    const listCall = requestJira.mock.calls[0]?.[0] as string;
    expect(decodeURIComponent(listCall)).toContain('labels = "kind-change" AND statusCategory != Done');
    expect(kvsGet).toHaveBeenCalledWith('assessment:CHG-1');
  });

  it('falls back to the labelled demo portfolio when no change exists', async () => {
    requestJira.mockResolvedValue(json({ issues: [] }));
    const portfolio = await getPortfolio(false);
    expect(portfolio.mode).toBe('demo');
    expect(portfolio.rows).toHaveLength(6);
    expect(portfolio.notes[0]).toMatch(/No open change requests/);
  });

  it('reports a change it cannot analyse instead of failing the page', async () => {
    requestJira.mockImplementation(async (path: string) => {
      if (path.includes('fields=key&')) return json({ issues: [{ key: 'CHG-1' }, { key: 'CHG-9' }] });
      if (path.includes('/issue/CHG-1')) return json(change('CHG-1', []));
      return json({}, 500);
    });
    const portfolio = await getPortfolio(false);
    expect(portfolio.rows.map((row) => row.key)).toEqual(['CHG-1']);
    expect(portfolio.notes.some((note) => note.startsWith('CHG-9 could not be analysed'))).toBe(true);
  });

  it('caps the page and says so', async () => {
    const keys = Array.from({ length: PORTFOLIO_MAX_CHANGES + 1 }, (_, index) => ({
      key: `CHG-${index + 1}`,
    }));
    requestJira.mockImplementation(async (path: string) => {
      if (path.includes('fields=key&')) return json({ issues: keys });
      const match = /\/issue\/(CHG-\d+)/.exec(path);
      if (match) return json(change(match[1], []));
      return json({}, 404);
    });
    const portfolio = await getPortfolio(false);
    expect(portfolio.rows).toHaveLength(PORTFOLIO_MAX_CHANGES);
    expect(portfolio.truncated).toBe(true);
  });

  it('serves the demo portfolio without touching Jira in demo mode', async () => {
    const portfolio = await getPortfolio(true);
    expect(portfolio.mode).toBe('demo');
    expect(requestJira).not.toHaveBeenCalled();
  });
});

describe('portfolioJql (REQ-014, REQ-015)', () => {
  it('scopes to one project when asked', () => {
    expect(portfolioJql()).toBe(
      'labels = "kind-change" AND statusCategory != Done ORDER BY updated DESC',
    );
    expect(portfolioJql('CHG')).toBe(
      'project = "CHG" AND labels = "kind-change" AND statusCategory != Done ORDER BY updated DESC',
    );
  });
});

describe('mapWithConcurrency (REQ-014)', () => {
  it('keeps order and never exceeds the limit', async () => {
    let active = 0;
    let peak = 0;
    const result = await mapWithConcurrency([5, 1, 4, 2, 3], 2, async (value) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, value));
      active -= 1;
      return value * 10;
    });
    expect(result).toEqual([50, 10, 40, 20, 30]);
    expect(peak).toBe(2);
  });
});
