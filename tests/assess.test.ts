import { describe, expect, it } from 'vitest';
import { applyAssessment, mergeAssessments } from '../src/engine/assess';
import { getDemoAnalysis } from '../src/forge/demo';
import type { Assessment } from '../src/engine/types';

const stability: Assessment = {
  category: 'stability',
  status: 'impacted',
  rationale: 'Supplier change can alter particle size and dissolution.',
  owner: 'QA',
  updatedBy: 'test',
  updatedAt: '2026-12-21T00:00:00.000Z',
};

describe('assessment updates (REQ-004, REQ-006)', () => {
  it('adds a new category without dropping the rest', () => {
    const demo = getDemoAnalysis();
    const merged = mergeAssessments(demo.assessments, [stability]);
    expect(merged).toHaveLength(demo.assessments.length + 1);
    expect(merged.find((item) => item.category === 'stability')?.status).toBe('impacted');
  });

  it('raises coverage and clears the stability blind spot', () => {
    const before = getDemoAnalysis();
    expect(before.coverage.covered).toBe(7);
    expect(before.blindSpots.map((gap) => gap.category)).toContain('stability');

    const after = applyAssessment(before, stability);
    expect(after.coverage.covered).toBe(8);
    expect(after.blindSpots.map((gap) => gap.category)).not.toContain('stability');
    expect(after.silentLinks.map((gap) => gap.category)).not.toContain('stability');
  });
});
