import { describe, expect, it } from 'vitest';
import { buildAssessmentDraft } from '../src/engine/draft';
import { getDemoAnalysis } from '../src/forge/demo';

describe('assessment draft (REQ-008, REQ-012)', () => {
  it('cites the change, blind spots, linked evidence and history', () => {
    const draft = buildAssessmentDraft(getDemoAnalysis());
    expect(draft).toContain('CHG-101');
    expect(draft).toContain('Stability');
    expect(draft).toContain('STB-3');
    expect(draft).toContain('REG-2');
    expect(draft).toContain('Labeling');
    expect(draft).toContain('no linked record');
    expect(draft).toContain('CHG-077');
    expect(draft).toContain('CAPA-14');
    expect(draft).toContain('Public evidence signals');
    expect(draft).toContain('D-0350-2023');
    expect(draft).toContain('microcrystalline cellulose');
    expect(draft).toContain('Matched Jira context: CHG-101');
    expect(draft).toContain('Suggested review areas: Supplier, Stability, Quality');
    expect(draft).toContain('Suggestions only; not assessments and not part of the risk score.');
    expect(draft).toContain('https://api.fda.gov');
    expect(draft).toContain('not a causal determination or regulatory conclusion');
    expect(draft).toContain('Requires human review and approval.');
  });

  it('lists every approval readiness gate with its outcome', () => {
    const draft = buildAssessmentDraft(getDemoAnalysis());
    expect(draft).toContain('Readiness: Not ready for approval - 2 blockers and 2 warnings');
    expect(draft).toContain('- [BLOCKER] Every linked record has been reviewed: Linked but unassessed: STB-3, REG-2.');
    expect(draft).toContain('- [WARNING] No open deviations on linked records');
    expect(draft).toContain('- [PASS] The full impact graph is visible');
  });

  it('states when the checked-in snapshot has no match', () => {
    const draft = buildAssessmentDraft(
      getDemoAnalysis(undefined, {
        records: [],
        meta: {
          label: 'Public FDA snapshot',
          retrievedAt: '2026-12-21',
          recordCount: 0,
          disclaimer:
            'Public evidence signal only; not a causal determination or regulatory conclusion.',
        },
        notes: [],
        warnings: [],
      }),
    );

    expect(draft).toContain('No matching public evidence found in the checked-in snapshot.');
    expect(draft).toContain('not a causal determination or regulatory conclusion');
  });
});
