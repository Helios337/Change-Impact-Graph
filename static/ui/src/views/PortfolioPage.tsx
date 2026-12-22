import { useCallback, useEffect, useState } from 'react';
import type { CellState, Portfolio, PortfolioRow } from '@engine/portfolio';
import type { Category, Kind, ReadinessStatus } from '@engine/types';
import { Button } from '../components/Button';
import { Coverage } from '../components/Coverage';
import { Icon, type IconName } from '../components/Icon';
import { Lozenge } from '../components/Lozenge';
import { ReadinessLozenge } from '../components/Readiness';
import { Risk } from '../components/Risk';
import { DataNotes, ErrorState, InlineError, LiveUnavailable, Loading, SafetyFooter } from '../components/States';
import { call, errorMessage, isPreview, openIssue } from '../lib/host';
import { summaryWithoutKey } from '../lib/text';

const SHORT: Record<Category, string> = {
  risk: 'Risk',
  documentation: 'Docs',
  training: 'Training',
  validation: 'Validation',
  equipment: 'Equipment',
  supplier: 'Supplier',
  stability: 'Stability',
  regulatory: 'Regulatory',
  labeling: 'Labeling',
  'batch-record': 'Batch',
};

const KIND_LABEL: Partial<Record<Kind, string>> = {
  sop: 'SOP',
  equipment: 'Equipment',
  supplier: 'Supplier',
  'quality-agreement': 'Quality agreement',
  validation: 'Validation',
  stability: 'Stability',
  regulatory: 'Regulatory',
  labeling: 'Labeling',
  'batch-record': 'Batch record',
};

const CELL: Record<CellState, { icon: IconName | null; label: string }> = {
  covered: { icon: 'success', label: 'Assessed' },
  silent: { icon: 'warning', label: 'Record linked, not assessed' },
  gap: { icon: 'missing', label: 'No record, not assessed' },
  'not-required': { icon: null, label: 'Not required' },
};

type Filter = 'all' | ReadinessStatus;

export function PortfolioPage() {
  const preview = isPreview();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liveUnavailable, setLiveUnavailable] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(
    async (demoMode: boolean): Promise<Portfolio | null> => {
      setLoading(true);
      setError(null);
      try {
        if (preview) {
          const { previewPortfolio } = await import('../preview');
          setPortfolio(previewPortfolio);
          return previewPortfolio;
        }
        const next = await call<Portfolio>('getPortfolio', { demoMode });
        setPortfolio(next);
        return next;
      } catch (loadError) {
        setError(errorMessage(loadError, 'Could not load the portfolio. Refresh the page and try again.'));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [preview],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  async function toggleMode(useDemo: boolean) {
    setLiveUnavailable(null);
    const next = await load(useDemo);
    if (!useDemo && next?.mode === 'demo') {
      setLiveUnavailable(next.notes[0] ?? 'Live data is not available, so demo data is shown.');
    }
  }

  if (loading && !portfolio) {
    return <Loading label="Loading change portfolio" />;
  }
  if (error && !portfolio) {
    return <ErrorState title="Portfolio unavailable" message={error} onRetry={() => void load(false)} />;
  }
  if (!portfolio) {
    return <Loading label="Loading change portfolio" />;
  }

  const isDemo = portfolio.mode === 'demo';
  const { tiles, collisions, systemicGaps } = portfolio;
  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: tiles.total },
    { id: 'blocked', label: 'Not ready', count: tiles.blocked },
    { id: 'attention', label: 'Needs attention', count: tiles.attention },
    { id: 'ready', label: 'Ready for review', count: tiles.ready },
  ];
  const rows = portfolio.rows.filter((row) => filter === 'all' || row.readiness === filter);

  return (
    <div className={`app app-portfolio${loading ? ' app-loading' : ''}`} aria-busy={loading}>
      <header className="bar">
        <div className="bar-copy">
          {/* Jira prints the page title above the app. */}
          <h1 className="visually-hidden">Change Impact Portfolio</h1>
          <p className="subtle">
            {isDemo && (
              <>
                <Lozenge tone="information">Demo data</Lozenge>{' '}
              </>
            )}
            {tiles.total} open change{tiles.total === 1 ? '' : 's'}, {tiles.averageCoverage}% average
            coverage, {collisions.length} record{collisions.length === 1 ? '' : 's'} shared between
            changes
          </p>
        </div>
        {!preview && (
          <div className="button-group">
            <Button appearance="subtle" onClick={() => void load(isDemo)} disabled={loading}>
              <Icon name="refresh" />
              Refresh
            </Button>
            <Button onClick={() => void toggleMode(!isDemo)} disabled={loading}>
              {isDemo ? 'Use live data' : 'Use demo data'}
            </Button>
          </div>
        )}
      </header>

      {error && <InlineError>{error}</InlineError>}
      {liveUnavailable && <LiveUnavailable reason={liveUnavailable} />}

      {portfolio.rows.length === 0 ? (
        <section className="empty-state">
          <h2>No open change requests</h2>
          <p>
            Label a Jira work item <code>kind-change</code> and give it a <code>ctype-*</code> label,
            then link its records. It appears here. You can also switch to demo data.
          </p>
        </section>
      ) : (
        <div className="portfolio">
          <section aria-labelledby="queue-heading" className="portfolio-queue">
            <div className="toolbar">
              <h2 id="queue-heading">Approval queue</h2>
              <div className="filters" role="group" aria-label="Filter by readiness">
                {filters.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="filter"
                    aria-pressed={filter === item.id}
                    onClick={() => setFilter(item.id)}
                  >
                    {item.label} <span className="count">{item.count}</span>
                  </button>
                ))}
              </div>
            </div>
            {rows.length === 0 ? (
              <p className="empty">No changes with this readiness.</p>
            ) : (
              <QueueTable rows={rows} live={!isDemo} />
            )}
          </section>

          <section aria-labelledby="collision-heading" className="portfolio-shared">
            <div className="toolbar">
              <h2 id="collision-heading">Change collisions</h2>
            </div>
            <p className="subtle">
              Records that several open changes touch. Assess those changes together.
            </p>
            {collisions.length === 0 ? (
              <p className="empty">No shared records between open changes.</p>
            ) : (
              <ul className="shared">
                {collisions.map((collision) => (
                  <li key={collision.key}>
                    <span>
                      <strong>{collision.key}</strong>{' '}
                      {summaryWithoutKey(collision.key, collision.summary)}
                    </span>
                    <span className="subtle">
                      {KIND_LABEL[collision.kind] ?? collision.kind} in{' '}
                      {collision.changeKeys.join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="heatmap-heading" className="portfolio-heatmap">
            <div className="toolbar">
              <h2 id="heatmap-heading">Impact coverage</h2>
              <ul className="legend" aria-label="Legend">
                {(Object.keys(CELL) as CellState[]).map((state) => (
                  <li key={state}>
                    <CellMark state={state} />
                    {CELL[state].label}
                  </li>
                ))}
              </ul>
            </div>
            <div className="table-scroll">
              <table className="table heatmap">
                <thead>
                  <tr>
                    <th scope="col">Change</th>
                    {portfolio.categories.map((category) => (
                      <th key={category.category} scope="col" title={category.label}>
                        {SHORT[category.category]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {portfolio.rows.map((row) => (
                    <tr key={row.key}>
                      <th scope="row">{row.key}</th>
                      {portfolio.categories.map((category) => {
                        const state = row.cells[category.category];
                        return (
                          <td
                            key={category.category}
                            className={`cell cell-${state}`}
                            title={`${row.key}, ${category.label}: ${CELL[state].label}`}
                          >
                            <CellMark state={state} />
                            <span className="visually-hidden">{CELL[state].label}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="systemic-heading" className="portfolio-gaps">
            <div className="toolbar">
              <h2 id="systemic-heading">Systemic gaps</h2>
            </div>
            <p className="subtle">Impact areas nobody has assessed, by number of changes.</p>
            {systemicGaps.length === 0 ? (
              <p className="empty">Every required area is assessed across the portfolio.</p>
            ) : (
              <ul className="gaps">
                {systemicGaps.map((gap) => (
                  <li key={gap.category}>
                    <strong>{gap.label}</strong>
                    <span className="subtle">{gap.changeKeys.join(', ')}</span>
                    <span className="count">{gap.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <DataNotes notes={portfolio.notes} />
      <SafetyFooter />
    </div>
  );
}

function QueueTable({ rows, live }: { rows: PortfolioRow[]; live: boolean }) {
  return (
    <div className="table-scroll">
      <table className="table queue">
        <thead>
          <tr>
            <th scope="col">Key</th>
            <th scope="col">Summary</th>
            <th scope="col">Readiness</th>
            <th scope="col">Risk</th>
            <th scope="col">Assessed</th>
            <th scope="col">Look into</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">
                {live ? (
                  <button type="button" className="link" onClick={() => void openIssue(row.key)}>
                    {row.key}
                  </button>
                ) : (
                  row.key
                )}
              </th>
              <td>
                {row.summary}
                <span className="cell-sub">{row.changeTypeLabel}</span>
              </td>
              <td title={row.readinessHeadline}>
                <ReadinessLozenge status={row.readiness} />
              </td>
              <td>
                <Risk band={row.riskBand} score={row.riskScore} />
              </td>
              <td>
                <Coverage {...row.coverage} />
              </td>
              <td>
                {row.openDeviations.length > 0 && (
                  <span className="cell-line">
                    Open deviation <Keys keys={row.openDeviations} />
                  </span>
                )}
                {row.historyFlags.length > 0 && (
                  <span className="cell-line">
                    Past problem on <Keys keys={row.historyFlags} />
                  </span>
                )}
                {row.openDeviations.length === 0 && row.historyFlags.length === 0 && (
                  <span className="subtle">Nothing flagged</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Record keys that wrap between keys, never inside one. */
function Keys({ keys }: { keys: string[] }) {
  return keys.map((key, index) => (
    <span key={key}>
      <span className="keys">
        {key}
        {index < keys.length - 1 && ','}
      </span>{' '}
    </span>
  ));
}

function CellMark({ state }: { state: CellState }) {
  const { icon } = CELL[state];
  return icon ? <Icon name={icon} /> : <span className="cell-dash" aria-hidden="true" />;
}
