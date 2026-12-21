import { useEffect, useState } from 'react';
import { applyAssessment } from '@engine/assess';
import { buildAssessmentDraft } from '@engine/draft';
import type {
  Analysis,
  Assessment,
  AssessmentStatus,
  Category,
} from '@engine/types';
import { AssessmentDrawer } from './components/AssessmentDrawer';
import { BlindSpots } from './components/BlindSpots';
import { CoverageRing } from './components/CoverageRing';
import { ExternalEvidencePanel } from './components/ExternalEvidencePanel';
import { HistoryPanel } from './components/HistoryPanel';
import { ImpactMap } from './components/ImpactMap';
import { NodeDetail } from './components/NodeDetail';
import { RecordsPanel } from './components/RecordsPanel';
import { RiskBadge } from './components/RiskBadge';

export default function App() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [issueKey, setIssueKey] = useState('');
  const [siteUrl, setSiteUrl] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [assessCategory, setAssessCategory] = useState<Category | null>(null);
  const [copied, setCopied] = useState(false);
  const [creatingTasks, setCreatingTasks] = useState(false);
  const [confirmingTasks, setConfirmingTasks] = useState(false);
  const [taskMessage, setTaskMessage] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);

  useEffect(() => {
    void load(false);
    // Load once; the mode button triggers later loads explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load(requestedDemo: boolean) {
    setLoading(true);
    setError(null);
    try {
      if (new URLSearchParams(window.location.search).has('preview')) {
        const { previewAnalysis } = await import('./preview');
        setAnalysis(previewAnalysis);
        setIssueKey('CHG-101');
        setSelectedKey(null);
        return;
      }

      const { invoke, view } = await import('@forge/bridge');
      const context = await view.getContext();
      const key = (context as { extension?: { issue?: { key?: string } } }).extension?.issue?.key;
      if (!key) {
        throw new Error('Open this panel from a Jira issue.');
      }

      const next = (await invoke<Analysis>('getImpact', {
        issueKey: key,
        demoMode: requestedDemo,
      })) as Analysis;
      setIssueKey(key);
      setSiteUrl((context as { siteUrl?: string }).siteUrl);
      setAnalysis(next);
      setSelectedKey(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load the impact map. Refresh the page and try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleMode() {
    if (!analysis) {
      return;
    }
    await load(analysis.mode !== 'demo');
  }

  async function save(
    status: Exclude<AssessmentStatus, 'not-assessed'>,
    rationale: string,
    owner: string,
  ) {
    if (!analysis || !assessCategory) {
      return;
    }

    if (new URLSearchParams(window.location.search).has('preview')) {
      const saved: Assessment = {
        category: assessCategory,
        status,
        rationale,
        owner: owner || undefined,
        updatedBy: 'preview',
        updatedAt: new Date().toISOString(),
      };
      setAnalysis(applyAssessment(analysis, saved));
      setAssessCategory(null);
      return;
    }

    const { invoke } = await import('@forge/bridge');
    const saved = (await invoke<Assessment>('saveAssessment', {
      issueKey,
      demoMode: analysis.mode === 'demo',
      category: assessCategory,
      status,
      rationale,
      owner,
    })) as Assessment;
    setAnalysis(applyAssessment(analysis, saved));
    setAssessCategory(null);
  }

  async function copyDraft() {
    if (!analysis) {
      return;
    }
    const text = buildAssessmentDraft(analysis);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      fallbackCopy(text);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function createTasks() {
    if (!analysis || analysis.mode !== 'live' || analysis.blindSpots.length === 0) {
      return;
    }

    setCreatingTasks(true);
    setTaskMessage(null);
    setTaskError(null);
    try {
      const { invoke } = await import('@forge/bridge');
      const result = (await invoke<{ created: string[]; skipped: string[] }>(
        'createFollowUpTasks',
        {
          issueKey,
          categories: analysis.blindSpots.map((gap) => gap.category),
        },
      )) as { created: string[]; skipped: string[] };
      setTaskMessage(
        `Created ${result.created.length} task${result.created.length === 1 ? '' : 's'}; skipped ${result.skipped.length} existing.`,
      );
    } catch (createError) {
      setTaskError(
        createError instanceof Error
          ? createError.message
          : 'Could not create follow-up tasks.',
      );
    } finally {
      setCreatingTasks(false);
    }
  }

  if (loading && !analysis) {
    return <Loading />;
  }

  if (error && !analysis) {
    return <ErrorState message={error} onRetry={() => void load(false)} />;
  }

  if (!analysis) {
    return <Loading />;
  }

  const selected = selectedKey
    ? analysis.graph.nodes.find((node) => node.key === selectedKey) ?? null
    : null;
  const currentCategory = assessCategory
    ? analysis.categories.find((category) => category.category === assessCategory) ?? null
    : null;
  const isPreview = new URLSearchParams(window.location.search).has('preview');

  return (
    <div className={`panel${loading ? ' panel-loading' : ''}`} aria-busy={loading}>
      <header className="panel-header case-header">
        <div className="case-header-top">
          <div className="title-copy">
            <div className="eyebrow">Change Impact Graph</div>
            <h1>{analysis.change.key}</h1>
            <p>{analysis.change.summary}</p>
          </div>
          <div className="case-score">
            <CoverageRing
              covered={analysis.coverage.covered}
              total={analysis.coverage.total}
              percent={analysis.coverage.percent}
            />
            <RiskBadge risk={analysis.risk} />
          </div>
        </div>
        <div className="chip-row">
          <span className="chip chip-type">{analysis.change.changeTypeLabel}</span>
          <span className="chip chip-status">{analysis.change.status}</span>
          <span className={`chip ${analysis.mode === 'live' ? 'chip-live' : 'chip-muted'}`}>
            {analysis.mode === 'live' ? 'Live data' : 'Demo data'}
          </span>
          <span className="case-facts">
            <span className="case-fact">{analysis.graph.nodes.length} issues</span>
            <span className="case-fact">{analysis.blindSpots.length} blind spots</span>
            <span className="case-fact">
              {(analysis.externalEvidence ?? []).length} public signals
            </span>
          </span>
        </div>
      </header>

      <div className={`demo-banner ${analysis.mode === 'live' ? 'live-banner' : ''}`} role="status">
        <div className="banner-copy">
          <span className="banner-label">
            {analysis.mode === 'demo' ? 'Demo scenario' : 'Live Jira data'}
          </span>
          <span>
            {analysis.mode === 'demo'
              ? issueKey === 'CHG-101'
                ? 'Synthetic CHG-101 data.'
                : `Synthetic data. Showing CHG-101 on ${issueKey}.`
              : `${analysis.graph.nodes.length} issues in view. Assessments are saved for this change.`}
          </span>
        </div>
        {!isPreview && (
          <button type="button" className="banner-action" onClick={toggleMode} disabled={loading}>
            {analysis.mode === 'demo' ? 'Use live data' : 'Use demo data'}
          </button>
        )}
      </div>

      {error && (
        <div className="inline-error" role="alert">
          {error}
        </div>
      )}

      <div className="panel-body">
        <div className="panel-main">
          <section className="card map-card" aria-labelledby="map-heading">
            <div className="section-heading">
              <h2 id="map-heading">Impact map</h2>
              <span className="muted">{analysis.graph.nodes.length} issues in view</span>
            </div>
            <ImpactMap
              analysis={analysis}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
              siteUrl={siteUrl}
            />
            {selected && <NodeDetail node={selected} />}
          </section>

          <BlindSpots blindSpots={analysis.blindSpots} onAssess={setAssessCategory} />
          <HistoryPanel history={analysis.history} />
        </div>

        <aside className="panel-side" aria-label="Supporting records">
          <ExternalEvidencePanel
            items={analysis.externalEvidence ?? []}
            meta={analysis.evidenceMeta}
            warnings={analysis.evidenceWarnings ?? []}
          />
          <RecordsPanel
            categories={analysis.categories}
            onAssess={setAssessCategory}
            unclassified={analysis.graph.unclassified}
          />
        </aside>
      </div>

      <section className="actions-bar" aria-label="Assessment actions">
        <div className="actions-buttons">
          <button type="button" className="button-secondary" onClick={copyDraft}>
            {copied ? 'Draft copied' : 'Copy assessment draft'}
          </button>
          {analysis.mode === 'live' && analysis.blindSpots.length > 0 && (
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                setTaskMessage(null);
                setTaskError(null);
                setConfirmingTasks(true);
              }}
              disabled={creatingTasks}
            >
              {creatingTasks
                ? 'Creating tasks...'
                : `Create ${analysis.blindSpots.length} follow-up tasks`}
            </button>
          )}
        </div>
        <span className="actions-hint muted">
          Ask Rovo chat for the <strong>Change Impact Analyst</strong> agent to explain the gaps.
        </span>
      </section>

      {taskMessage && <p className="success-text">{taskMessage}</p>}
      {taskError && <p className="error-text">{taskError}</p>}

      {confirmingTasks && analysis.mode === 'live' && (
        <div className="confirm-bar" role="alertdialog" aria-label="Confirm follow-up tasks">
          <span>
            Create {analysis.blindSpots.length} follow-up task
            {analysis.blindSpots.length === 1 ? '' : 's'} in this project?
          </span>
          <div className="confirm-actions">
            <button
              type="button"
              className="button-secondary"
              onClick={() => setConfirmingTasks(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingTasks(false);
                void createTasks();
              }}
            >
              Create tasks
            </button>
          </div>
        </div>
      )}

      {analysis.notes.length > 0 && (
        <details className="notes">
          <summary>Data notes</summary>
          <ul>
            {analysis.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      )}

      <footer className="panel-footer">
        <p>
          <strong>Decision support only.</strong> A qualified human must review and approve every
          assessment.
        </p>
        <p>
          Not 21 CFR Part 11 compliant or GxP validated. Required categories are a configurable
          heuristic, not regulatory advice. No real patient or production data.
        </p>
      </footer>

      {currentCategory && (
        <AssessmentDrawer
          category={currentCategory}
          onClose={() => setAssessCategory(null)}
          onSave={save}
        />
      )}
    </div>
  );
}

function fallbackCopy(text: string) {
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  document.body.removeChild(area);
}

function Loading() {
  return (
    <div className="panel" aria-busy="true" aria-label="Loading impact map">
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-block" />
      <div className="skeleton skeleton-block" />
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="panel">
      <div className="error-card" role="alert">
        <h1>Impact map unavailable</h1>
        <p>{message}</p>
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}
