import { useCallback, useEffect, useState } from 'react';
import { applyAssessment } from '@engine/assess';
import { buildAssessmentDraft } from '@engine/draft';
import type { Analysis, Assessment } from '@engine/types';
import type { SaveAssessment } from '../components/AssessmentForm';
import { Button } from '../components/Button';
import { Coverage } from '../components/Coverage';
import { ExternalEvidencePanel } from '../components/ExternalEvidencePanel';
import { HistoryPanel } from '../components/HistoryPanel';
import { ImpactMap } from '../components/ImpactMap';
import { Lozenge } from '../components/Lozenge';
import { ReadinessChecks, ReadinessMessage } from '../components/Readiness';
import { RecordsPanel } from '../components/RecordsPanel';
import { Risk } from '../components/Risk';
import { DataNotes, ErrorState, InlineError, LiveUnavailable, Loading, SafetyFooter } from '../components/States';
import { TabPanel, Tabs } from '../components/Tabs';
import { call, copyText, errorMessage, isPreview, openPortfolio } from '../lib/host';

type TabId = 'overview' | 'records' | 'history' | 'evidence';

export function IssuePanel({ issueKey }: { issueKey?: string }) {
  const preview = isPreview();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liveUnavailable, setLiveUnavailable] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('overview');
  const [savedMessage, setSavedMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [creatingTasks, setCreatingTasks] = useState(false);
  const [confirmingTasks, setConfirmingTasks] = useState(false);
  const [taskMessage, setTaskMessage] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);

  const load = useCallback(
    async (demoMode: boolean): Promise<Analysis | null> => {
      setLoading(true);
      setError(null);
      try {
        if (preview) {
          const { previewAnalysis } = await import('../preview');
          setAnalysis(previewAnalysis);
          return previewAnalysis;
        }
        if (!issueKey) {
          throw new Error('Open this panel from a Jira work item.');
        }
        const next = await call<Analysis>('getImpact', { issueKey, demoMode });
        setAnalysis(next);
        return next;
      } catch (loadError) {
        setError(errorMessage(loadError, 'Could not load the impact map. Refresh the page and try again.'));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [issueKey, preview],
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

  const save: SaveAssessment = async (area, status, rationale, owner) => {
    if (!analysis) {
      return;
    }
    const saved = preview
      ? ({
          category: area.category,
          status,
          rationale,
          owner: owner || undefined,
          updatedBy: 'preview',
          updatedAt: new Date().toISOString(),
        } satisfies Assessment)
      : await call<Assessment>('saveAssessment', {
          issueKey,
          demoMode: analysis.mode === 'demo',
          category: area.category,
          status,
          rationale,
          owner,
        });
    const next = applyAssessment(analysis, saved);
    setAnalysis(next);
    setSavedMessage(
      `${area.label} saved. ${next.coverage.covered} of ${next.coverage.total} areas assessed, risk ${next.risk.band} ${next.risk.score}.`,
    );
  };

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

  const isDemo = analysis.mode === 'demo';
  const gaps = analysis.blindSpots.length;
  const recordCount =
    analysis.categories.reduce((sum, area) => sum + area.nodes.length, 0) +
    analysis.graph.unclassified.length;
  const evidence = analysis.externalEvidence ?? [];
  const taskLabel = `${gaps} follow-up task${gaps === 1 ? '' : 's'}`;

  return (
    <div className={`app app-panel${loading ? ' app-loading' : ''}`} aria-busy={loading}>
      <header className="bar">
        <div className="bar-copy">
          {isDemo ? (
            <>
              <h1>
                {analysis.change.key} {analysis.change.summary}
              </h1>
              <p className="subtle">
                <Lozenge tone="information">Demo data</Lozenge>{' '}
                {preview || issueKey === 'CHG-101'
                  ? 'Synthetic records, not from Jira.'
                  : `Synthetic records, not from Jira. Showing CHG-101 on ${issueKey}.`}
              </p>
            </>
          ) : (
            <p className="subtle">
              {analysis.change.changeTypeLabel} with {recordCount} linked record
              {recordCount === 1 ? '' : 's'}
            </p>
          )}
        </div>
        <div className="button-group">
          {!preview && (
            <Button appearance="subtle" onClick={() => void toggleMode(!isDemo)} disabled={loading}>
              {isDemo ? 'Use live data' : 'Use demo data'}
            </Button>
          )}
          <Button appearance="subtle" onClick={() => void openPortfolio()}>
            Portfolio
          </Button>
          <Button onClick={() => void copyDraft()}>
            {copied ? 'Draft copied' : 'Copy assessment draft'}
          </Button>
        </div>
      </header>

      {error && <InlineError>{error}</InlineError>}
      {liveUnavailable && <LiveUnavailable reason={liveUnavailable} />}

      <section className="verdict" aria-labelledby="readiness-heading">
        <ReadinessMessage readiness={analysis.readiness} />
        <dl className="facts">
          <div>
            <dt>Areas assessed</dt>
            <dd>
              <Coverage {...analysis.coverage} />
            </dd>
          </div>
          <div>
            <dt>Risk score</dt>
            <dd title={analysis.risk.formula}>
              <Risk band={analysis.risk.band} score={analysis.risk.score} />
            </dd>
          </div>
          <div>
            <dt>Gates passed</dt>
            <dd>
              {analysis.readiness.passed} of {analysis.readiness.total}
            </dd>
          </div>
        </dl>
        <ReadinessChecks readiness={analysis.readiness} />
      </section>

      <p className="visually-hidden" role="status">
        {savedMessage}
      </p>

      <Tabs<TabId>
        idPrefix="panel"
        label="Impact sections"
        active={tab}
        onChange={setTab}
        items={[
          { id: 'overview', label: 'Impact map' },
          { id: 'records', label: 'Records', count: recordCount },
          { id: 'history', label: 'History', count: analysis.history.length },
          { id: 'evidence', label: 'Evidence', count: evidence.length },
        ]}
      />

      <TabPanel idPrefix="panel" id="overview" active={tab === 'overview'}>
        <div className="toolbar">
          <h2>{gaps === 0 ? 'Every required area is assessed' : `${gaps} blind spot${gaps === 1 ? '' : 's'} to assess`}</h2>
          {!isDemo && gaps > 0 && !confirmingTasks && (
            <Button
              compact
              disabled={creatingTasks}
              onClick={() => {
                setTaskMessage(null);
                setTaskError(null);
                setConfirmingTasks(true);
              }}
            >
              {creatingTasks ? 'Creating tasks' : `Create ${taskLabel}`}
            </Button>
          )}
        </div>
        {confirmingTasks && !isDemo && (
          <div className="message message-information" role="alertdialog" aria-label="Confirm follow-up tasks">
            <p className="message-body">
              This creates {taskLabel} in this project, one for each blind spot, linked to this
              change.
            </p>
            <div className="button-group">
              <Button
                autoFocus
                compact
                appearance="primary"
                onClick={() => {
                  setConfirmingTasks(false);
                  void createTasks();
                }}
              >
                Create tasks
              </Button>
              <Button compact appearance="subtle" onClick={() => setConfirmingTasks(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {taskMessage && (
          <p className="task-result" role="status">
            {taskMessage}
          </p>
        )}
        {taskError && <InlineError>{taskError}</InlineError>}
        <ImpactMap analysis={analysis} onSave={save} />
      </TabPanel>
      <TabPanel idPrefix="panel" id="records" active={tab === 'records'}>
        <RecordsPanel categories={analysis.categories} unclassified={analysis.graph.unclassified} />
      </TabPanel>
      <TabPanel idPrefix="panel" id="history" active={tab === 'history'}>
        <HistoryPanel history={analysis.history} />
      </TabPanel>
      <TabPanel idPrefix="panel" id="evidence" active={tab === 'evidence'}>
        <ExternalEvidencePanel
          items={evidence}
          meta={analysis.evidenceMeta}
          warnings={analysis.evidenceWarnings ?? []}
        />
      </TabPanel>

      <p className="subtle">
        Ask the <strong>Change Impact Analyst</strong> in Rovo chat to explain these results.
      </p>
      <DataNotes notes={analysis.notes} />
      <SafetyFooter />
    </div>
  );
}
