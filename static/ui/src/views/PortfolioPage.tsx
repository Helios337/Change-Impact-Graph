import { useCallback, useEffect, useState } from 'react';
import type { CellState, Portfolio, PortfolioRow } from '@engine/portfolio';
import type { Category, Kind } from '@engine/types';
import { Icon, type IconName } from '../components/Icon';
import { ReadinessPill } from '../components/ReadinessCard';
import { ErrorState, Loading, SafetyFooter } from '../components/States';
import { call, errorMessage, isPreview, openIssue } from '../lib/host';

const SHORT: Record<Category, string> = {
  risk: 'Risk',
  documentation: 'Docs',
  training: 'Train',
  validation: 'Valid',
  equipment: 'Equip',
  supplier: 'Supp',
  stability: 'Stab',
  regulatory: 'Reg',
  labeling: 'Label',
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
  covered: { icon: 'check', label: 'Assessed' },
  silent: { icon: 'warning', label: 'Linked record, not assessed' },
  gap: { icon: 'cross', label: 'Required, no assessment' },
  'not-required': { icon: null, label: 'Not required for this change type' },
};

export function PortfolioPage() {
  const preview = isPreview();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (demoMode: boolean) => {
      setLoading(true);
      setError(null);
      try {
        if (preview) {
          const { previewPortfolio } = await import('../preview');
          setPortfolio(previewPortfolio);
        } else {
          setPortfolio(await call<Portfolio>('getPortfolio', { demoMode }));
        }
      } catch (loadError) {
        setError(errorMessage(loadError, 'Could not load the portfolio. Refresh the page and try again.'));
      } finally {
        setLoading(false);
      }
    },
    [preview],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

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
  const { tiles } = portfolio;
  const maxGap = Math.max(1, ...portfolio.systemicGaps.map((gap) => gap.count));
  const open = (row: PortfolioRow) => {
    if (!isDemo) {
      void openIssue(row.key);
    }
  };

  return (
    <div className={`app app-portfolio${loading ? ' app-loading' : ''}`} aria-busy={loading}>
      <header className="page-header">
        <div className="title-copy">
          <div className="eyebrow">Change Impact Graph</div>
          <h1>Change control portfolio</h1>
          <p>
            Every open change request, ranked by what blocks approval review. Spot shared records
            that several changes touch at once before one change invalidates another.
          </p>
        </div>
        <div className="page-actions">
          <span className={`chip ${isDemo ? 'chip-demo' : 'chip-live'}`}>
            {isDemo ? 'Demo data' : 'Live data'}
          </span>
          {!preview && (
            <>
              <button
                type="button"
                className="button-secondary"
                onClick={() => void load(portfolio.mode === 'live')}
                disabled={loading}
                aria-label="Refresh portfolio"
              >
                <Icon name="refresh" size={14} />
                Refresh
              </button>
              <button type="button" onClick={() => void load(!isDemo)} disabled={loading}>
                {isDemo ? 'Use live data' : 'Use demo data'}
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="inline-error" role="alert">
          {error}
        </div>
      )}

      <section className="tiles" aria-label="Portfolio summary">
        <Tile label="Open changes" value={tiles.total} />
        <Tile label="Not ready" value={tiles.blocked} tone="danger" icon="cross" />
        <Tile label="Needs attention" value={tiles.attention} tone="warning" icon="warning" />
        <Tile label="Ready for review" value={tiles.ready} tone="success" icon="check" />
        <Tile label="Average coverage" value={`${tiles.averageCoverage}%`} />
        <Tile label="Collisions" value={tiles.collisions} tone={tiles.collisions > 0 ? 'warning' : undefined} />
      </section>

      {portfolio.rows.length === 0 ? (
        <section className="card empty-card">
          <h2>No open change requests</h2>
          <p className="muted">
            Label a Jira issue <code>kind-change</code> and a <code>ctype-*</code> type, link its
            records, and it appears here. Or switch to demo data.
          </p>
        </section>
      ) : (
        <div className="portfolio-grid">
          <div className="portfolio-main">
            <section className="card" aria-labelledby="queue-heading">
              <div className="section-heading">
                <h2 id="queue-heading">Approval queue</h2>
                <span className="muted">Not ready first, then highest risk</span>
              </div>
              <div className="table-scroll">
                <table className="queue-table">
                  <thead>
                    <tr>
                      <th scope="col">Change</th>
                      <th scope="col">Readiness</th>
                      <th scope="col">Risk</th>
                      <th scope="col">Coverage</th>
                      <th scope="col">Signals</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.rows.map((row) => (
                      <tr key={row.key}>
                        <th scope="row">
                          {isDemo ? (
                            <span className="row-key">{row.key}</span>
                          ) : (
                            <button type="button" className="row-key row-link" onClick={() => open(row)}>
                              {row.key}
                            </button>
                          )}
                          <span className="row-summary">{row.summary}</span>
                          <span className="row-type">{row.changeTypeLabel}</span>
                        </th>
                        <td>
                          <ReadinessPill status={row.readiness} compact />
                          <span className="row-sub">{row.readinessHeadline}</span>
                        </td>
                        <td>
                          <span className={`risk-chip risk-chip-${row.riskBand}`}>
                            {row.riskBand === 'high' ? 'High' : row.riskBand === 'medium' ? 'Medium' : 'Low'}
                            <span className="risk-chip-score">{row.riskScore}</span>
                          </span>
                        </td>
                        <td>
                          <div className="meter" aria-label={`${row.coverage.covered} of ${row.coverage.total} covered`}>
                            <div className="meter-track">
                              <div className="meter-fill" style={{ width: `${row.coverage.percent}%` }} />
                            </div>
                            <span className="meter-value">
                              {row.coverage.covered}/{row.coverage.total}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="signal-list">
                            {row.openDeviations.length > 0 && (
                              <span className="signal signal-warning" title={`Open deviations: ${row.openDeviations.join(', ')}`}>
                                {row.openDeviations.length} open deviation{row.openDeviations.length === 1 ? '' : 's'}
                              </span>
                            )}
                            {row.historyFlags.length > 0 && (
                              <span className="signal signal-danger" title={`Similar prior changes with CAPA or deviation: ${row.historyFlags.join(', ')}`}>
                                Prior CAPA
                              </span>
                            )}
                            {row.openDeviations.length === 0 && row.historyFlags.length === 0 && (
                              <span className="muted">None</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {isDemo && (
                <p className="table-note muted">Demo rows are synthetic and do not open Jira issues.</p>
              )}
            </section>

            <section className="card" aria-labelledby="heatmap-heading">
              <div className="section-heading">
                <h2 id="heatmap-heading">Impact coverage heatmap</h2>
                <span className="muted">Changes by required impact area</span>
              </div>
              <div className="table-scroll">
                <table className="heatmap">
                  <thead>
                    <tr>
                      <th scope="col">
                        <span className="visually-hidden">Change</span>
                      </th>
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
                          const meta = CELL[state];
                          return (
                            <td key={category.category}>
                              <span
                                className={`cell cell-${state}`}
                                title={`${row.key} - ${category.label}: ${meta.label}`}
                                aria-label={`${category.label}: ${meta.label}`}
                                role="img"
                              >
                                {meta.icon && <Icon name={meta.icon} size={12} />}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="legend" aria-label="Heatmap legend">
                {(['covered', 'silent', 'gap', 'not-required'] as CellState[]).map((state) => (
                  <span key={state} className="legend-item">
                    <span className={`cell cell-${state} cell-legend`} aria-hidden="true">
                      {CELL[state].icon && <Icon name={CELL[state].icon!} size={10} />}
                    </span>
                    {CELL[state].label}
                  </span>
                ))}
              </div>
            </section>
          </div>

          <aside className="portfolio-side" aria-label="Cross-change signals">
            <section className="card" aria-labelledby="collision-heading">
              <div className="section-heading">
                <h2 id="collision-heading">Change collisions</h2>
                <span className="count-pill">{portfolio.collisions.length}</span>
              </div>
              <p className="card-intro muted">
                Records directly touched by more than one open change. Assess them together so one
                change does not invalidate another.
              </p>
              {portfolio.collisions.length === 0 ? (
                <p className="success">No shared records between open changes.</p>
              ) : (
                <ul className="collision-list">
                  {portfolio.collisions.map((collision) => (
                    <li key={collision.key} className="collision">
                      <div className="collision-top">
                        <strong>{collision.key}</strong>
                        <span className="collision-kind">{KIND_LABEL[collision.kind] ?? collision.kind}</span>
                      </div>
                      <div className="collision-summary">{collision.summary}</div>
                      <div className="collision-changes">
                        {collision.changeKeys.map((key) => (
                          <span key={key} className="chip chip-muted">
                            {key}
                          </span>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card" aria-labelledby="systemic-heading">
              <div className="section-heading">
                <h2 id="systemic-heading">Systemic gaps</h2>
                <span className="muted">Changes missing each area</span>
              </div>
              {portfolio.systemicGaps.length === 0 ? (
                <p className="success">Every required area is assessed across the portfolio.</p>
              ) : (
                <ul className="bar-list">
                  {portfolio.systemicGaps.map((gap) => (
                    <li key={gap.category} title={`${gap.label}: ${gap.changeKeys.join(', ')}`}>
                      <span className="bar-label">{gap.label}</span>
                      <span className="bar-value">{gap.count}</span>
                      <span className="bar-track" aria-hidden="true">
                        <span className="bar-fill" style={{ width: `${(gap.count / maxGap) * 100}%` }} />
                      </span>
                      <span className="bar-keys">{gap.changeKeys.join(', ')}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}

      {portfolio.notes.length > 0 && (
        <details className="notes">
          <summary>Data notes</summary>
          <ul>
            {portfolio.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      )}

      <SafetyFooter />
    </div>
  );
}

function Tile({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: number | string;
  tone?: 'danger' | 'warning' | 'success';
  icon?: IconName;
}) {
  return (
    <div className={`tile${tone ? ` tile-${tone}` : ''}`}>
      <span className="tile-label">
        {icon && <Icon name={icon} size={12} />}
        {label}
      </span>
      <strong className="tile-value">{value}</strong>
    </div>
  );
}
