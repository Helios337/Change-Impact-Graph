import { CATEGORY_META, CATEGORY_ORDER } from './categories';
import type {
  Analysis,
  Category,
  Kind,
  ReadinessStatus,
  RiskBand,
} from './types';

/**
 * Portfolio view across every open change request. Pure: it takes analyses the
 * adapters already built and derives the cross-change picture that no single
 * issue panel can show.
 */

export type CellState = 'covered' | 'silent' | 'gap' | 'not-required';

export type PortfolioRow = {
  key: string;
  summary: string;
  status: string;
  changeTypeLabel: string;
  url?: string;
  coverage: Analysis['coverage'];
  riskBand: RiskBand;
  riskScore: number;
  readiness: ReadinessStatus;
  readinessHeadline: string;
  blockers: number;
  blindSpots: Category[];
  silentLinks: Category[];
  openDeviations: string[];
  historyFlags: string[];
  recordCount: number;
  cells: Record<Category, CellState>;
};

export type SystemicGap = {
  category: Category;
  label: string;
  count: number;
  changeKeys: string[];
};

/** A record that two or more in-flight changes touch at the same time. */
export type Collision = {
  key: string;
  summary: string;
  kind: Kind;
  changeKeys: string[];
};

export type PortfolioTiles = {
  total: number;
  blocked: number;
  attention: number;
  ready: number;
  highRisk: number;
  averageCoverage: number;
  openGaps: number;
  collisions: number;
};

export type Portfolio = {
  mode: 'demo' | 'live';
  rows: PortfolioRow[];
  tiles: PortfolioTiles;
  categories: { category: Category; label: string }[];
  systemicGaps: SystemicGap[];
  collisions: Collision[];
  notes: string[];
  truncated: boolean;
};

/** Kinds that describe a shared asset rather than an outcome or another change. */
const COLLISION_KINDS: ReadonlySet<Kind> = new Set<Kind>([
  'sop',
  'equipment',
  'supplier',
  'quality-agreement',
  'validation',
  'stability',
  'regulatory',
  'labeling',
  'batch-record',
]);

const READINESS_RANK: Record<ReadinessStatus, number> = { blocked: 0, attention: 1, ready: 2 };

export function buildPortfolio(input: {
  mode: 'demo' | 'live';
  analyses: Analysis[];
  notes?: string[];
  truncated?: boolean;
}): Portfolio {
  const rows = input.analyses.map(toRow).sort(compareRows);

  const systemicGaps: SystemicGap[] = CATEGORY_ORDER.map((category) => {
    const changeKeys = rows
      .filter((row) => row.cells[category] === 'gap' || row.cells[category] === 'silent')
      .map((row) => row.key);
    return {
      category,
      label: CATEGORY_META[category].label,
      count: changeKeys.length,
      changeKeys,
    };
  })
    .filter((gap) => gap.count > 0)
    .sort((a, b) => b.count - a.count || CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category));

  const collisions = findCollisions(input.analyses);
  const total = rows.length;

  return {
    mode: input.mode,
    rows,
    tiles: {
      total,
      blocked: rows.filter((row) => row.readiness === 'blocked').length,
      attention: rows.filter((row) => row.readiness === 'attention').length,
      ready: rows.filter((row) => row.readiness === 'ready').length,
      highRisk: rows.filter((row) => row.riskBand === 'high').length,
      averageCoverage:
        total === 0
          ? 0
          : Math.round(rows.reduce((sum, row) => sum + row.coverage.percent, 0) / total),
      openGaps: rows.reduce((sum, row) => sum + row.blindSpots.length, 0),
      collisions: collisions.length,
    },
    categories: CATEGORY_ORDER.map((category) => ({
      category,
      label: CATEGORY_META[category].label,
    })),
    systemicGaps,
    collisions,
    notes: input.notes ?? [],
    truncated: input.truncated ?? false,
  };
}

function toRow(analysis: Analysis): PortfolioRow {
  const cells = {} as Record<Category, CellState>;
  for (const category of analysis.categories) {
    cells[category.category] = !category.required
      ? 'not-required'
      : category.covered
        ? 'covered'
        : category.silentLink
          ? 'silent'
          : 'gap';
  }
  const deviations = analysis.readiness.checks.find((check) => check.id === 'open-deviations');

  return {
    key: analysis.change.key,
    summary: analysis.change.summary,
    status: analysis.change.status,
    changeTypeLabel: analysis.change.changeTypeLabel,
    url: analysis.change.url,
    coverage: analysis.coverage,
    riskBand: analysis.risk.band,
    riskScore: analysis.risk.score,
    readiness: analysis.readiness.status,
    readinessHeadline: analysis.readiness.headline,
    blockers: analysis.readiness.checks.filter(
      (check) => !check.passed && check.severity === 'blocker',
    ).length,
    blindSpots: analysis.blindSpots.map((gap) => gap.category),
    silentLinks: analysis.silentLinks.map((gap) => gap.category),
    openDeviations: deviations?.keys ?? [],
    historyFlags: analysis.history
      .filter((prior) => prior.outcomes.length > 0)
      .map((prior) => prior.key),
    recordCount: Math.max(0, analysis.graph.nodes.length - 1),
    cells,
  };
}

/** Blocked first, then highest risk score, then lowest coverage, then key. */
function compareRows(a: PortfolioRow, b: PortfolioRow): number {
  return (
    READINESS_RANK[a.readiness] - READINESS_RANK[b.readiness] ||
    b.riskScore - a.riskScore ||
    a.coverage.percent - b.coverage.percent ||
    a.key.localeCompare(b.key, undefined, { numeric: true })
  );
}

/**
 * Two open changes that both directly touch the same SOP, equipment, supplier
 * or validation record can invalidate each other's assessment. Only direct
 * links (depth 1) count, so a distant shared neighbour is not a collision.
 */
export function findCollisions(analyses: Analysis[]): Collision[] {
  const byRecord = new Map<string, { summary: string; kind: Kind; changes: Set<string> }>();

  for (const analysis of analyses) {
    const rootKey = analysis.change.key;
    for (const node of analysis.graph.nodes) {
      if (node.key === rootKey || !COLLISION_KINDS.has(node.kind)) {
        continue;
      }
      if (analysis.graph.depthByNode[node.key] !== 1) {
        continue;
      }
      const entry = byRecord.get(node.key) ?? {
        summary: node.summary,
        kind: node.kind,
        changes: new Set<string>(),
      };
      entry.changes.add(rootKey);
      byRecord.set(node.key, entry);
    }
  }

  return [...byRecord.entries()]
    .filter(([, entry]) => entry.changes.size > 1)
    .map(([key, entry]) => ({
      key,
      summary: entry.summary,
      kind: entry.kind,
      changeKeys: [...entry.changes].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    }))
    .sort(
      (a, b) =>
        b.changeKeys.length - a.changeKeys.length ||
        a.key.localeCompare(b.key, undefined, { numeric: true }),
    );
}

/** Compact Rovo payload: small, flat, and enough to answer "what is blocked and why". */
export function compactPortfolio(portfolio: Portfolio) {
  return {
    mode: portfolio.mode,
    tiles: portfolio.tiles,
    changes: portfolio.rows.map((row) => ({
      key: row.key,
      summary: row.summary,
      readiness: row.readiness,
      readinessHeadline: row.readinessHeadline,
      risk: `${row.riskBand} (${row.riskScore})`,
      coverage: `${row.coverage.covered}/${row.coverage.total}`,
      blindSpots: row.blindSpots.map((category) => CATEGORY_META[category].label),
      openDeviations: row.openDeviations,
      historyFlags: row.historyFlags,
    })),
    systemicGaps: portfolio.systemicGaps.map((gap) => ({
      label: gap.label,
      count: gap.count,
      changeKeys: gap.changeKeys,
    })),
    collisions: portfolio.collisions,
    notes: portfolio.notes,
    truncated: portfolio.truncated,
  };
}
