import { useCallback, useEffect, useState } from 'react';
import { applyAssessment } from '@engine/assess';
import { buildAssessmentDraft } from '@engine/draft';
import type { Analysis, Assessment, AssessmentStatus, Category } from '@engine/types';
import { AssessmentDrawer } from '../components/AssessmentDrawer';
import { BlindSpots } from '../components/BlindSpots';
import { CoverageRing } from '../components/CoverageRing';
import { ExternalEvidencePanel } from '../components/ExternalEvidencePanel';
import { HistoryPanel } from '../components/HistoryPanel';
import { Icon } from '../components/Icon';
import { ImpactMap } from '../components/ImpactMap';
import { NodeDetail } from '../components/NodeDetail';
import { ReadinessCard } from '../components/ReadinessCard';
import { RecordsPanel } from '../components/RecordsPanel';
import { RiskBadge } from '../components/RiskBadge';
import { ErrorState, Loading, SafetyFooter } from '../components/States';
import { TabPanel, Tabs } from '../components/Tabs';
import { call, copyText, errorMessage, isPreview, openPortfolio } from '../lib/host';

type TabId = 'overview' | 'records' | 'history' | 'evidence';

export function IssuePanel({ issueKey }: { issueKey?: string }) {
  const preview = isPreview();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('overview');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [assessCategory, setAssessCategory] = useState<Category | null>(null);
  const [copied, setCopied] = useState(false);
  const [creatingTasks, setCreatingTasks] = useState(false);
  const [confirmingTasks, setConfirmingTasks] = useState(false);
  const [taskMessage, setTaskMessage] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);

  const load = useCallback(
    async (demoMode: boolean) => {
      setLoading(true);
      setError(null);
      try {
        if (preview) {
          const { previewAnalysis } = await import('../preview');
          setAnalysis(previewAnalysis);
        } else {
          if (!issueKey) {
            throw new Error('Open this panel from a Jira issue.');
          }
          setAnalysis(await call<Analysis>('getImpact', { issueKey, demoMode }));
        }
        setSelectedKey(null);
      } catch (loadError) {
        setError(errorMessage(loadError, 'Could not load the impact map. Refresh the page and try again.'));
      } finally {
        setLoading(false);
      }
    },
    [issueKey, preview],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  async function save(
    status: Exclude<AssessmentStatus, 'not-assessed'>,
    rationale: string,
    owner: string,
  ) {
    if (!analysis || !assessCategory) {
      return;
    }
    const saved = preview
      ? ({
          category: assessCategory,
          status,
          rationale,
          owner: owner || undefined,
          updatedBy: 'preview',
          updatedAt: new Date().toISOString(),
        } satisfies Assessment)
      : await call<Assessment>('saveAssessment', {
          issueKey,
          demoMode: analysis.mode === 'demo',
          category: assessCategory,
          status,
          rationale,
          owner,
        });
    setAnalysis(applyAssessment(analysis, saved));
    setAssessCategory(null);
  }

  async function copyDraft() {
    if (!analysis) {
      return;
    }
    await copyText(buildAssessmentDraft(analysis));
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
      const result = await call<{ created: string[]; skipped: string[] }>('createFollowUpTasks', {
        issueKey,
        categories: analysis.blindSpots.map((gap) => gap.category),
      });
      setTaskMessage(
        `Created ${result.created.length} task${result.created.length === 1 ? '' : 's'}; skipped ${result.skipped.length} existing.`,
      );
    } catch (createError) {
      setTaskError(errorMessage(createError, 'Could not create follow-up tasks.'));
    } finally {
      setCreatingTasks(false);
    }
  }

  if (loading && !analysis) {
    return <Loading label="Loading impact map" />;
  }
  if (error && !analysis) {
    return <ErrorState title="Impact map unavailable" message={error} onRetry={() => void load(false)} />;
  }
  if (!analysis) {
    return <Loading label="Loading impact map" />;
  }

  const selected = selectedKey
    ? analysis.graph.nodes.find((node) => node.key === selectedKey) ?? null
    : null;
  const currentCategory = assessCategory
    ? analysis.categories.find((category) => category.category === assessCategory) ?? null
    : null;
  const recordCount = analysis.categories.reduce((sum, category) => sum + category.nodes.length, 0);
  const evidenceCount = (analysis.externalEvidence ?? []).length;
  const isDemo = analysis.mode === 'demo';

  return (
    <div className={`app app-panel${loading ? ' app-loading' : ''}`} aria-busy={loading}>
      <header className="case-header">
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
          <span className={`chip ${isDemo ? 'chip-demo' : 'chip-live'}`}>
            {isDemo ? 'Demo data' : 'Live data'}
          </span>
          <span className="case-facts">
            <span className="case-fact">{analysis.graph.nodes.length} issues</span>
            <span className="case-fact">{analysis.blindSpots.length} blind spots</span>
            <span className="case-fact">{evidenceCount} public signals</span>
          </span>
        </div>
      </header>

      <div className={`mode-banner ${isDemo ? 'mode-banner-demo' : 'mode-banner-live'}`} role="status">
        <div className="banner-copy">
          <span className="banner-label">{isDemo ? 'Demo scenario' : 'Live Jira data'}</span>
          <span>
            {isDemo
              ? issueKey === 'CHG-101' || preview
                ? 'Synthetic CHG-101 data.'
                : `Synthetic data. Showing CHG-101 on ${issueKey}.`
              : `${analysis.graph.nodes.length} issues in view. Assessments are saved for this change.`}
          </span>
        </div>
        <div className="banner-actions">
          <button type="button" className="banner-action" onClick={() => void openPortfolio()}>
            <Icon name="grid" size={12} />
            Portfolio
          </button>
          {!preview && (
            <button
              type="button"
              className="banner-action"
              onClick={() => void load(!isDemo)}
              disabled={loading}
            >
              {isDemo ? 'Use live data' : 'Use demo data'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="inline-error" role="alert">
          {error}
        </div>
      )}

      <ReadinessCard readiness={analysis.readiness} />

      <Tabs<TabId>
        idPrefix="panel"
        label="Impact sections"
        active={tab}
        onChange={setTab}
        items={[
          { id: 'overview', label: 'Overview', count: analysis.blindSpots.length, tone: 'warning' },
          { id: 'records', label: 'Records', count: recordCount },
          { id: 'history', label: 'History', count: analysis.history.length },
          { id: 'evidence', label: 'Evidence', count: evidenceCount },
        ]}
      />

      <TabPanel idPrefix="panel" id="overview" active={tab === 'overview'}>
        <div className="overview-grid">
          <section className="card map-card" aria-labelledby="map-heading">
            <div className="section-heading">
              <h2 id="map-heading">Impact map</h2>
              <span className="muted">Select a record for details</span>
            </div>
            <ImpactMap analysis={analysis} selectedKey={selectedKey} onSelect={setSelectedKey} />
            {selected && <NodeDetail node={selected} onClose={() => setSelectedKey(null)} />}
          </section>
          <BlindSpots blindSpots={analysis.blindSpots} onAssess={setAssessCategory} />
        </div>
      </TabPanel>
      <TabPanel idPrefix="panel" id="records" active={tab === 'records'}>
        <RecordsPanel
          categories={analysis.categories}
          onAssess={setAssessCategory}
          unclassified={analysis.graph.unclassified}
        />
      </TabPanel>
      <TabPanel idPrefix="panel" id="history" active={tab === 'history'}>
        <HistoryPanel history={analysis.history} />
      </TabPanel>
      <TabPanel idPrefix="panel" id="evidence" active={tab === 'evidence'}>
        <ExternalEvidencePanel
          items={analysis.externalEvidence ?? []}
          meta={analysis.evidenceMeta}
          warnings={analysis.evidenceWarnings ?? []}
        />
      </TabPanel>

      <section className="actions-bar" aria-label="Assessment actions">
        <div className="actions-buttons">
          <button type="button" onClick={copyDraft}>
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
                : `Create ${analysis.blindSpots.length} follow-up task${analysis.blindSpots.length === 1 ? '' : 's'}`}
            </button>
          )}
        </div>
        <span className="actions-hint muted">
          Ask the <strong>Change Impact Analyst</strong> in Rovo chat to explain the gaps.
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
            <button type="button" className="button-secondary" onClick={() => setConfirmingTasks(false)}>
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

      <SafetyFooter />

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
