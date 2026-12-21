import type { Readiness, ReadinessCheck, ReadinessStatus } from '@engine/types';
import { READINESS_LABEL } from '@engine/readiness';
import { Icon, type IconName } from './Icon';

const STATUS_ICON: Record<ReadinessStatus, IconName> = {
  ready: 'check',
  attention: 'warning',
  blocked: 'cross',
};

export function ReadinessPill({ status, compact = false }: { status: ReadinessStatus; compact?: boolean }) {
  const label = compact
    ? status === 'ready'
      ? 'Ready'
      : status === 'attention'
        ? 'Attention'
        : 'Not ready'
    : READINESS_LABEL[status];
  return (
    <span className={`readiness-pill readiness-${status}`}>
      <Icon name={STATUS_ICON[status]} size={12} />
      {label}
    </span>
  );
}

/**
 * The verdict a QA reviewer reads first: can this change go to approval review,
 * and if not, which gate stops it. Every gate names the exact records.
 */
export function ReadinessCard({ readiness }: { readiness: Readiness }) {
  return (
    <section
      className={`card readiness-card readiness-card-${readiness.status}`}
      aria-labelledby="readiness-heading"
    >
      <div className="readiness-top">
        <div className={`readiness-mark readiness-mark-${readiness.status}`} aria-hidden="true">
          <Icon name={STATUS_ICON[readiness.status]} size={18} />
        </div>
        <div className="readiness-copy">
          <h2 id="readiness-heading">{READINESS_LABEL[readiness.status]}</h2>
          <p>{readiness.headline}</p>
        </div>
        <div className="readiness-score" aria-label={`${readiness.passed} of ${readiness.total} gates pass`}>
          <strong>
            {readiness.passed}/{readiness.total}
          </strong>
          <span>gates pass</span>
        </div>
      </div>
      <ol className="gate-list">
        {readiness.checks.map((check) => (
          <Gate key={check.id} check={check} />
        ))}
      </ol>
    </section>
  );
}

function Gate({ check }: { check: ReadinessCheck }) {
  const state = check.passed ? 'pass' : check.severity === 'blocker' ? 'blocker' : 'warning';
  const icon: IconName = check.passed ? 'check' : check.severity === 'blocker' ? 'cross' : 'warning';
  const stateLabel = check.passed ? 'Pass' : check.severity === 'blocker' ? 'Blocker' : 'Warning';
  return (
    <li className={`gate gate-${state}`}>
      <span className="gate-icon" aria-hidden="true">
        <Icon name={icon} size={12} />
      </span>
      <div className="gate-copy">
        <div className="gate-label">
          {check.label}
          <span className="gate-state">{stateLabel}</span>
        </div>
        {!check.passed && <div className="gate-detail">{check.detail}</div>}
      </div>
    </li>
  );
}
