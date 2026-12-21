import { describe, expect, it } from 'vitest';
import { applyAssessment } from '../src/engine/assess';
import { readinessStatus } from '../src/engine/readiness';
import type { Assessment, Category, ReadinessCheck } from '../src/engine/types';
import { getDemoAnalysis } from '../src/forge/demo';

function assessment(category: Category): Assessment {
  return {
    category,
    status: 'impacted',
    rationale: `${category} reviewed`,
    updatedBy: 'test',
    updatedAt: '2026-12-21T00:00:00.000Z',
  };
}

function check(id: ReadinessCheck['id']) {
  const found = getDemoAnalysis().readiness.checks.find((item) => item.id === id);
  if (!found) throw new Error(`missing check ${id}`);
  return found;
}

describe('approval readiness (REQ-009)', () => {
  it('blocks CHG-101 on its planted gaps and names the exact records', () => {
    const { readiness } = getDemoAnalysis();
    expect(readiness.status).toBe('blocked');
    expect(readiness.headline).toBe('2 blockers and 2 warnings before approval review.');
    expect(readiness.passed).toBe(1);
    expect(readiness.total).toBe(5);
    expect(check('coverage').keys).toEqual(['stability', 'regulatory', 'labeling']);
    expect(check('silent-links').keys).toEqual(['STB-3', 'REG-2']);
    expect(check('open-deviations').keys).toEqual(['DEV-22']);
    expect(check('history').keys).toEqual(['CHG-077', 'CAPA-14']);
    expect(check('visibility').passed).toBe(true);
  });

  it('drops to "attention" once every blind spot is assessed, and updates live', () => {
    let analysis = getDemoAnalysis();
    for (const category of ['stability', 'regulatory', 'labeling'] as Category[]) {
      analysis = applyAssessment(analysis, assessment(category));
    }
    expect(analysis.readiness.status).toBe('attention');
    expect(analysis.readiness.checks.filter((item) => !item.passed).map((item) => item.id)).toEqual(
      ['open-deviations', 'history'],
    );
  });

  it('ranks blockers above warnings', () => {
    const base = { label: '', detail: '', keys: [] };
    expect(
      readinessStatus([
        { ...base, id: 'coverage', severity: 'blocker', passed: true },
        { ...base, id: 'history', severity: 'warning', passed: true },
      ]),
    ).toBe('ready');
    expect(
      readinessStatus([
        { ...base, id: 'coverage', severity: 'blocker', passed: true },
        { ...base, id: 'history', severity: 'warning', passed: false },
      ]),
    ).toBe('attention');
    expect(
      readinessStatus([
        { ...base, id: 'coverage', severity: 'blocker', passed: false },
        { ...base, id: 'history', severity: 'warning', passed: false },
      ]),
    ).toBe('blocked');
  });

  it('never claims approval in its wording', () => {
    const text = JSON.stringify(getDemoAnalysis().readiness).toLowerCase();
    expect(text).not.toMatch(/\bapproved\b|compliant|validated|guarantee/);
  });
});
