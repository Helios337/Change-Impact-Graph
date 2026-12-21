import { describe, expect, it } from 'vitest';
import { analyzeScenario } from '../src/engine/analyze';
import { compactAnalysis } from '../src/engine/compact';
import {
  EVIDENCE_DISCLAIMER,
  matchEvidence,
  matchEvidenceWithWarnings,
  normalizeEvidenceText,
  validateEvidenceRecord,
} from '../src/engine/evidence';
import type { EvidenceRecord, GraphNode } from '../src/engine/types';
import { getEvidenceSnapshot, normalizeEvidenceSnapshot } from '../src/forge/evidence';
import { getDemoAnalysis } from '../src/forge/demo';
import { issueToNode, JIRA_ISSUE_FIELDS } from '../src/forge/jiraMapping';

const fetchedAt = '2026-12-21';

const change = {
  key: 'CHG-101',
  summary:
    'Qualify alternate supplier (Supplier B) for microcrystalline cellulose used in Metformin ER 500 mg tablets',
};

const provenance = {
  source: 'openFDA' as const,
  endpoint: 'https://api.fda.gov/drug/enforcement.json',
  query: 'search=recall_number:"D-0001-2023"',
  retrievedAt: fetchedAt,
};

function record(overrides: Partial<EvidenceRecord> = {}): EvidenceRecord {
  return {
    id: 'D-0001-2023',
    source: 'openfda-recall',
    title: 'Microcrystalline cellulose recall',
    summary: 'A public recall record for microcrystalline cellulose.',
    url: 'https://api.fda.gov/drug/enforcement.json?search=recall_number:%22D-0001-2023%22',
    publishedAt: '2023-03-08',
    relevance: 'medium',
    matchTerms: { ingredient: ['microcrystalline cellulose'] },
    suggestedCategories: ['supplier', 'quality'],
    provenance,
    ...overrides,
  };
}

function rootNode(overrides: Partial<GraphNode> = {}): GraphNode {
  return {
    key: 'CHG-101',
    kind: 'change',
    summary: change.summary,
    status: 'In review',
    source: 'fixture',
    ...overrides,
  };
}

describe('public evidence matching (REQ-007)', () => {
  it('matches an exact ingredient phrase and reports the Jira context', () => {
    const [match] = matchEvidence({
      change,
      nodes: [],
      records: [record()],
      fetchedAt,
    });

    expect(match.id).toBe('D-0001-2023');
    expect(match.matchedOn).toEqual(['ingredient: microcrystalline cellulose']);
    expect(match.matchedJiraContext).toEqual([
      {
        key: 'CHG-101',
        summary: change.summary,
        field: 'ingredient',
        term: 'microcrystalline cellulose',
        matchedTerm: 'microcrystalline cellulose',
      },
    ]);
    expect(match.suggestedCategories).toEqual(['supplier', 'quality']);
    expect(match.confidence).toBe('medium');
    expect(match.relevance).toBe('medium');
  });

  it('normalizes case, punctuation, whitespace and number-letter boundaries', () => {
    expect(normalizeEvidenceText('  Metformin   ER\n500mg. ')).toBe('metformin er 500 mg');
    expect(normalizeEvidenceText('Avicel PH-102')).toBe('avicel ph 102');

    const [match] = matchEvidence({
      change: { key: 'CHG-1', summary: 'Supplier change for MICROCRYSTALLINE   Cellulose.' },
      nodes: [],
      records: [record({ matchTerms: { ingredient: ['  MicroCrystalline   Cellulose '] } })],
      fetchedAt,
    });

    expect(match).toBeDefined();
    expect(match.matchedOn[0].toLowerCase()).toContain('microcrystalline');
  });

  it('matches conservative aliases as whole phrases', () => {
    const avicel = matchEvidence({
      change: { key: 'CHG-1', summary: 'Qualify an alternate Avicel PH-102 supplier.' },
      nodes: [],
      records: [record()],
      fetchedAt,
    });
    expect(avicel[0].matchedJiraContext[0].matchedTerm).toBe('avicel ph 102');

    const hcl = matchEvidence({
      change: { key: 'CHG-1', summary: 'Qualify metformin HCl API supplier.' },
      nodes: [],
      records: [record({ matchTerms: { ingredient: ['metformin hydrochloride'] } })],
      fetchedAt,
    });
    expect(hcl[0].matchedJiraContext[0].matchedTerm).toBe('metformin hcl');
  });

  it('does not match substrings or ambiguous acronyms', () => {
    for (const summary of [
      'Qualify an alternate Metforminx supplier.',
      'Qualify an alternate microcrystalline cellulosex supplier.',
      'MCC Laboratory access request.',
    ]) {
      const matches = matchEvidence({
        change: { key: 'CHG-1', summary },
        nodes: [],
        records: [record()],
        fetchedAt,
      });
      expect(matches).toEqual([]);
    }
  });

  it('returns no evidence when no explicit term matches', () => {
    const matches = matchEvidence({
      change: { key: 'CHG-1', summary: 'Qualify an alternate lactose supplier.' },
      nodes: [],
      records: [record()],
      fetchedAt,
    });

    expect(matches).toEqual([]);
  });

  it('downgrades a company-only match to low confidence and low relevance', () => {
    const [match] = matchEvidence({
      change: { key: 'CHG-1', summary: 'Teva is the current excipient supplier.' },
      nodes: [],
      records: [
        record({
          relevance: 'high',
          matchTerms: { company: ['Teva'] },
        }),
      ],
      fetchedAt,
    });

    expect(match.confidence).toBe('low');
    expect(match.relevance).toBe('low');
  });

  it('returns multiple records in deterministic relevance and confidence order', () => {
    const matches = matchEvidence({
      change,
      nodes: [],
      records: [
        record({
          id: 'D-LOW',
          relevance: 'medium',
          url: 'https://api.fda.gov/drug/enforcement.json?search=recall_number:%22D-LOW%22',
          provenance: {
            ...provenance,
            query: 'search=recall_number:"D-LOW"',
          },
        }),
        record({
          id: 'D-HIGH',
          relevance: 'high',
          url: 'https://api.fda.gov/drug/enforcement.json?search=recall_number:%22D-HIGH%22',
          provenance: {
            ...provenance,
            query: 'search=recall_number:"D-HIGH"',
          },
          matchTerms: {
            product: ['metformin er 500 mg'],
            ingredient: ['metformin'],
          },
        }),
      ],
      fetchedAt,
    });

    expect(matches.map((match) => match.id)).toEqual(['D-HIGH', 'D-LOW']);
    expect(matches[0].confidence).toBe('high');
  });

  it('keeps a record that is missing optional date and company fields', () => {
    const [match] = matchEvidence({
      change,
      nodes: [],
      records: [
        record({
          publishedAt: undefined,
          company: undefined,
          classification: undefined,
        }),
      ],
      fetchedAt,
    });

    expect(match.publishedAt).toBeUndefined();
    expect(match.title).toBe('Microcrystalline cellulose recall');
  });

  it('preserves source, record id, URL, retrieval date, provenance and disclaimer', () => {
    const [match] = matchEvidence({
      change,
      nodes: [],
      records: [record()],
      fetchedAt,
    });

    expect(match.source).toBe('openfda-recall');
    expect(match.id).toBe('D-0001-2023');
    expect(match.url).toContain('D-0001-2023');
    expect(match.fetchedAt).toBe(fetchedAt);
    expect(match.provenance).toEqual(provenance);
    expect(match.disclaimer).toBe(EVIDENCE_DISCLAIMER);
  });

  it('reports malformed records instead of silently hiding them', () => {
    const result = matchEvidenceWithWarnings({
      change,
      nodes: [],
      records: [
        record({ url: 'https://example.test/not-openfda' }),
        record(),
      ],
      fetchedAt,
    });

    expect(result.matches.map((match) => match.id)).toEqual(['D-0001-2023']);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toContain('url must be an official https://api.fda.gov URL');
  });

  it('matches exact Jira keys and summaries but excludes history and outcomes', () => {
    const nodes: GraphNode[] = [
      rootNode(),
      {
        key: 'SUP-1',
        kind: 'supplier',
        summary: 'Supplier A - current microcrystalline cellulose source',
        status: 'Approved',
        source: 'fixture',
      },
      {
        key: 'SUP-2',
        kind: 'supplier',
        summary: 'Supplier B - proposed alternate microcrystalline cellulose source',
        status: 'Proposed',
        source: 'fixture',
      },
      {
        key: 'CHG-077',
        kind: 'change',
        summary: 'Historical change for microcrystalline cellulose',
        status: 'Closed',
        source: 'fixture',
      },
      {
        key: 'CAPA-14',
        kind: 'capa',
        summary: 'CAPA for microcrystalline cellulose particle size',
        status: 'Closed',
        source: 'fixture',
      },
      {
        key: 'DEV-22',
        kind: 'deviation',
        summary: 'Deviation for microcrystalline cellulose CoA',
        status: 'Open',
        source: 'fixture',
      },
      {
        key: 'SUP-9',
        kind: 'supplier',
        summary: 'Unrelated microcrystalline cellulose record at depth two',
        status: 'Approved',
        source: 'fixture',
      },
    ];

    const [match] = matchEvidence({
      change,
      nodes,
      records: [record()],
      fetchedAt,
      depthByNode: {
        'CHG-101': 0,
        'SUP-1': 1,
        'SUP-2': 1,
        'CHG-077': 1,
        'CAPA-14': 2,
        'DEV-22': 1,
        'SUP-9': 2,
      },
    });

    expect(match.matchedJiraContext.map((item) => item.key)).toEqual([
      'CHG-101',
      'SUP-1',
      'SUP-2',
    ]);
    expect(match.matchedJiraContext[1]).toMatchObject({
      key: 'SUP-1',
      summary: 'Supplier A - current microcrystalline cellulose source',
      field: 'ingredient',
    });
    expect(match.matchedJiraContext.map((item) => item.key)).not.toContain('CAPA-14');
    expect(match.matchedJiraContext.map((item) => item.key)).not.toContain('DEV-22');
    expect(match.matchedJiraContext.map((item) => item.key)).not.toContain('SUP-9');
  });

  it('uses live Jira descriptions without adding new scopes', () => {
    const issue = issueToNode({
      key: 'CHG-1',
      fields: {
        summary: 'Supplier change',
        labels: ['kind-change', 'ctype-supplier'],
        description: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Qualify Avicel PH-102.' }],
            },
          ],
        },
      },
    });

    expect(JIRA_ISSUE_FIELDS).toContain('description');
    expect(issue.description).toContain('Avicel PH-102');

    const [match] = matchEvidence({
      change: { key: issue.key, summary: issue.summary, description: issue.description },
      nodes: [issue],
      records: [record()],
      fetchedAt,
    });
    expect(match.matchedJiraContext[0]).toMatchObject({
      key: 'CHG-1',
      summary: 'Supplier change',
      matchedTerm: 'avicel ph 102',
    });
  });
});

describe('evidence validation and snapshots (REQ-007)', () => {
  it('accepts the checked-in records with provenance and official URLs', () => {
    const snapshot = getEvidenceSnapshot();
    expect(snapshot.warnings).toEqual([]);
    expect(snapshot.records).toHaveLength(3);
    for (const item of snapshot.records) {
      expect(validateEvidenceRecord(item).valid).toBe(true);
      expect(item.provenance.retrievedAt).toBe('2026-12-21');
      const idPart =
        item.source === 'openfda-shortage' ? item.id.replace('SHORTAGE-', '') : item.id;
      expect(item.url).toContain(idPart);
      expect(item.url.startsWith('https://api.fda.gov/')).toBe(true);
    }
  });

  it('rejects malformed snapshot records and exposes metadata warnings', () => {
    const snapshot = normalizeEvidenceSnapshot({
      meta: {
        label: 'Public FDA snapshot',
        retrievedAt: '2026-12-21',
        recordCount: 9,
        disclaimer: EVIDENCE_DISCLAIMER,
        notLive: false,
      },
      records: [record(), { ...record(), id: 'BAD', url: 'https://example.test/bad' }],
    });

    expect(snapshot.records).toHaveLength(1);
    expect(snapshot.warnings.join(' ')).toContain('Snapshot record 2 rejected');
    expect(snapshot.warnings.join(' ')).toContain('meta.recordCount');
    expect(snapshot.warnings.join(' ')).toContain('meta.notLive');
  });

  it('fails safely when the snapshot is unavailable', () => {
    const snapshot = normalizeEvidenceSnapshot(null);
    expect(snapshot.records).toEqual([]);
    expect(snapshot.meta.recordCount).toBe(0);
    expect(snapshot.warnings[0]).toContain('missing');
    expect(snapshot.notes[0]).toContain('Jira analysis is unchanged');
  });

  it('keeps malformed records out of the analysis and reports warnings', () => {
    const bad = {
      ...record(),
      url: 'https://example.test/broken',
    } as EvidenceRecord;

    const analysis = analyzeScenario({
      rootKey: 'CHG-101',
      changeType: 'supplier',
      nodes: [rootNode()],
      edges: [],
      assessments: [],
      evidenceRecords: [bad, record()],
      evidenceMeta: {
        label: 'Public FDA snapshot',
        retrievedAt: fetchedAt,
        recordCount: 2,
        disclaimer: EVIDENCE_DISCLAIMER,
      },
      evidenceWarnings: ['Snapshot record 1 rejected: test warning.'],
    });

    expect(analysis.externalEvidence?.map((item) => item.id)).toEqual(['D-0001-2023']);
    expect(analysis.evidenceWarnings?.join(' ')).toContain('Snapshot record 1 rejected');
    expect(analysis.evidenceWarnings?.join(' ')).toContain('url must be an official');
    expect(analysis.coverage.total).toBe(10);
  });
});

describe('evidence in the analysis (REQ-007, REQ-015)', () => {
  it('does not change the core risk score when evidence matches', () => {
    const withoutEvidence = analyzeScenario({
      rootKey: 'CHG-101',
      changeType: 'supplier',
      nodes: [rootNode()],
      edges: [],
      assessments: [],
    });
    const withEvidence = analyzeScenario({
      rootKey: 'CHG-101',
      changeType: 'supplier',
      nodes: [rootNode()],
      edges: [],
      assessments: [],
      evidenceRecords: [record()],
      evidenceMeta: {
        label: 'Public FDA snapshot',
        retrievedAt: fetchedAt,
        recordCount: 1,
        disclaimer: EVIDENCE_DISCLAIMER,
      },
    });

    expect(withEvidence.risk).toEqual(withoutEvidence.risk);
    expect(withEvidence.externalEvidence).toHaveLength(1);
    expect(withEvidence.evidenceMeta?.retrievedAt).toBe(fetchedAt);
  });

  it('keeps suggestions separate from assessments and risk', () => {
    const withoutEvidence = analyzeScenario({
      rootKey: 'CHG-101',
      changeType: 'supplier',
      nodes: [rootNode()],
      edges: [],
      assessments: [],
    });
    const withEvidence = analyzeScenario({
      rootKey: 'CHG-101',
      changeType: 'supplier',
      nodes: [rootNode()],
      edges: [],
      assessments: [],
      evidenceRecords: [record()],
      evidenceMeta: {
        label: 'Public FDA snapshot',
        retrievedAt: fetchedAt,
        recordCount: 1,
        disclaimer: EVIDENCE_DISCLAIMER,
      },
    });

    expect(withEvidence.externalEvidence?.[0].suggestedCategories).toEqual([
      'supplier',
      'quality',
    ]);
    expect(withEvidence.risk).toEqual(withoutEvidence.risk);
    expect(withEvidence.categories.map((category) => category.status)).toEqual(
      withoutEvidence.categories.map((category) => category.status),
    );
  });

  it('keeps an empty evidence list separate from the Jira analysis', () => {
    const withoutEvidence = analyzeScenario({
      rootKey: 'CHG-101',
      changeType: 'supplier',
      nodes: [rootNode()],
      edges: [],
      assessments: [],
    });
    const analysis = analyzeScenario({
      rootKey: 'CHG-101',
      changeType: 'supplier',
      nodes: [rootNode()],
      edges: [],
      assessments: [],
      evidenceRecords: [],
      evidenceMeta: {
        label: 'Public FDA snapshot',
        retrievedAt: fetchedAt,
        recordCount: 0,
        disclaimer: EVIDENCE_DISCLAIMER,
      },
    });

    expect(analysis.externalEvidence).toEqual([]);
    expect(analysis.evidenceWarnings).toEqual([]);
    expect(analysis.risk).toEqual(withoutEvidence.risk);
  });

  it('matches the checked-in snapshot to the CHG-101 demo', () => {
    const analysis = getDemoAnalysis();
    const ids = analysis.externalEvidence?.map((item) => item.id) ?? [];

    expect(ids).toContain('D-0350-2023');
    expect(ids).toContain('D-1331-2020');
    expect(ids).toContain('SHORTAGE-0378-6002-91');
    expect(analysis.risk.score).toBe(51);
    expect(analysis.evidenceWarnings).toEqual([]);
    expect(analysis.externalEvidence?.every((item) => item.matchedJiraContext.length > 0)).toBe(
      true,
    );
  });

  it('returns the same evidence and warnings in the compact Rovo payload', () => {
    const analysis = getDemoAnalysis();
    const compact = compactAnalysis(analysis);

    expect(compact.externalEvidence.map((item) => item.id)).toEqual(
      analysis.externalEvidence?.map((item) => item.id),
    );
    expect(compact.externalEvidence).toHaveLength(3);
    expect(compact.externalEvidence.every((item) => item.url.includes('api.fda.gov'))).toBe(true);
    expect(compact.externalEvidence.every((item) => item.matchedJiraContext.length > 0)).toBe(
      true,
    );
    expect(compact.externalEvidence.every((item) => item.suggestedCategories.length > 0)).toBe(
      true,
    );
    expect(compact.externalEvidence.every((item) => item.provenance.retrievedAt === fetchedAt)).toBe(
      true,
    );
    expect(compact.evidenceMeta?.retrievedAt).toBe('2026-12-21');
    expect(compact.evidenceWarnings).toEqual([]);
  });
});
