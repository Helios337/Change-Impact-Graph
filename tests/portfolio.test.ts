import { describe, expect, it } from 'vitest';
import { buildPortfolio, compactPortfolio, findCollisions } from '../src/engine/portfolio';
import { getDemoPortfolioAnalyses } from '../src/forge/demo';

const portfolio = buildPortfolio({ mode: 'demo', analyses: getDemoPortfolioAnalyses() });

describe('demo portfolio (REQ-010)', () => {
  it('summarises six in-flight changes', () => {
    expect(portfolio.tiles).toEqual({
      total: 6,
      blocked: 3,
      attention: 1,
      ready: 2,
      highRisk: 2,
      averageCoverage: 82,
      openGaps: 7,
      collisions: 7,
    });
  });

  it('sorts blocked first, then by risk score, then by coverage', () => {
    expect(portfolio.rows.map((row) => [row.key, row.readiness, row.riskScore])).toEqual([
      ['CHG-102', 'blocked', 51],
      ['CHG-101', 'blocked', 51],
      ['CHG-105', 'blocked', 19],
      ['CHG-103', 'attention', 5],
      ['CHG-104', 'ready', 0],
      ['CHG-106', 'ready', 0],
    ]);
  });

  it('builds a category heatmap that separates silent links from empty gaps', () => {
    const chg101 = portfolio.rows.find((row) => row.key === 'CHG-101');
    expect(chg101?.cells.stability).toBe('silent');
    expect(chg101?.cells.labeling).toBe('gap');
    expect(chg101?.cells.risk).toBe('covered');
    const chg105 = portfolio.rows.find((row) => row.key === 'CHG-105');
    expect(chg105?.cells.validation).toBe('not-required');
  });

  it('finds the categories that are missing across several changes', () => {
    expect(portfolio.systemicGaps.slice(0, 2).map((gap) => [gap.category, gap.count])).toEqual([
      ['training', 2],
      ['regulatory', 2],
    ]);
  });

  it('detects shared records touched by more than one open change', () => {
    expect(portfolio.collisions.map((item) => [item.key, item.changeKeys])).toEqual([
      ['BR-2', ['CHG-101', 'CHG-102', 'CHG-103']],
      ['EQ-9', ['CHG-101', 'CHG-106']],
      ['REG-2', ['CHG-101', 'CHG-103']],
      ['SOP-12', ['CHG-101', 'CHG-105']],
      ['SOP-31', ['CHG-101', 'CHG-102']],
      ['STB-3', ['CHG-101', 'CHG-103']],
      ['VAL-7', ['CHG-101', 'CHG-103']],
    ]);
  });

  it('ignores training records, outcomes and indirect neighbours as collisions', () => {
    const keys = findCollisions(getDemoPortfolioAnalyses()).map((item) => item.key);
    expect(keys).not.toContain('TRN-6');
    expect(keys).not.toContain('DEV-22');
    expect(keys).not.toContain('CHG-077');
  });

  it('handles an empty portfolio', () => {
    const empty = buildPortfolio({ mode: 'live', analyses: [] });
    expect(empty.tiles.total).toBe(0);
    expect(empty.tiles.averageCoverage).toBe(0);
    expect(empty.collisions).toEqual([]);
  });

  it('keeps the Rovo payload small (REQ-015)', () => {
    const compact = compactPortfolio(portfolio);
    expect(compact.changes[0]).toMatchObject({
      key: 'CHG-102',
      readiness: 'blocked',
      risk: 'high (51)',
      coverage: '4/7',
      blindSpots: ['Training', 'Regulatory', 'Batch record'],
    });
    expect(JSON.stringify(compact).length).toBeLessThan(8000);
  });
});
