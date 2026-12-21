import { describe, expect, it } from 'vitest';
import demo from '../src/fixtures/demoGraph.json';
import { analyzeScenario } from '../src/engine/analyze';
import { evaluateImpact, isCovered } from '../src/engine/rules';
import type { Assessment, ChangeType, Edge, GraphNode } from '../src/engine/types';

const analysis = analyzeScenario({
  rootKey: demo.rootKey,
  changeType: demo.changeType as ChangeType,
  nodes: demo.nodes as unknown as GraphNode[],
  edges: demo.edges as Edge[],
  assessments: demo.assessments as Assessment[],
  maxDepth: 3,
});

describe('CHG-101 fixture (REQ-002, REQ-003, REQ-005, REQ-006, REQ-016)', () => {
  it('has the expected required-category matrix for a supplier change', () => {
    expect(analysis.requiredCategories).toEqual([
      'risk',
      'documentation',
      'training',
      'validation',
      'equipment',
      'supplier',
      'stability',
      'regulatory',
      'labeling',
      'batch-record',
    ]);
  });

  it('starts at 7 of 10 covered categories', () => {
    expect(analysis.coverage).toEqual({ covered: 7, total: 10, percent: 70 });
  });

  it('finds exactly the planted blind spots', () => {
    expect(analysis.blindSpots.map((gap) => gap.category)).toEqual([
      'stability',
      'regulatory',
      'labeling',
    ]);
  });

  it('flags stability and regulatory as silent links', () => {
    expect(analysis.silentLinks.map((gap) => gap.category)).toEqual(['stability', 'regulatory']);
    expect(analysis.blindSpots.find((gap) => gap.category === 'labeling')?.hasLinkedRecord).toBe(
      false,
    );
  });

  it('has no labeling node, so labeling stays a missing-record gap', () => {
    expect(analysis.graph.nodes.some((item) => item.kind === 'labeling')).toBe(false);
    expect(analysis.graph.groups.labeling).toEqual([]);
  });

  it('surfaces CHG-077 and its CAPA outcome', () => {
    const prior = analysis.history[0];
    expect(prior.key).toBe('CHG-077');
    expect(prior.sharedNodes).toContain('SUP-1');
    expect(prior.outcomes.map((outcome) => outcome.key)).toEqual(['CAPA-14']);
    expect(prior.score).toBe(0.31);
  });

  it('counts the open deviation on Supplier A', () => {
    expect(analysis.graph.signals.map((signal) => signal.key)).toContain('DEV-22');
    expect(analysis.risk.factors.openDeviations).toBe(1);
  });

  it('starts at high risk for the planted story', () => {
    expect(analysis.risk.band).toBe('high');
    expect(analysis.risk.score).toBe(51);
    expect(analysis.risk.factors).toEqual({
      silentLinks: 2,
      uncoveredCategories: 3,
      openDeviations: 1,
      historyFlags: 1,
    });
  });
});

describe('coverage rules (REQ-002, REQ-004)', () => {
  it('counts impacted and reasoned not-impacted as covered', () => {
    expect(
      isCovered({
        category: 'risk',
        status: 'impacted',
        rationale: '',
        updatedBy: 'test',
        updatedAt: '',
      }),
    ).toBe(true);
    expect(
      isCovered({
        category: 'risk',
        status: 'not-impacted',
        rationale: 'No change to the process.',
        updatedBy: 'test',
        updatedAt: '',
      }),
    ).toBe(true);
    expect(
      isCovered({
        category: 'risk',
        status: 'not-impacted',
        rationale: '   ',
        updatedBy: 'test',
        updatedAt: '',
      }),
    ).toBe(false);
  });

  it('distinguishes a missing rationale from an unassessed category', () => {
    const assessments = analysis.assessments.map((assessment) =>
      assessment.category === 'equipment'
        ? { ...assessment, status: 'not-impacted' as const, rationale: '   ' }
        : assessment,
    );
    const evaluation = evaluateImpact({
      changeType: 'supplier',
      graph: analysis.graph,
      assessments,
      history: [],
    });

    expect(evaluation.blindSpots.find((gap) => gap.category === 'equipment')?.reason).toBe(
      'missing-rationale',
    );
  });
});
