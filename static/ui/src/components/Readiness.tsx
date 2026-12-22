import type { Readiness as ReadinessResult, ReadinessStatus } from '@engine/types';
import { READINESS_LABEL } from '@engine/readiness';
import { Icon, type IconName } from './Icon';
import { Lozenge, type LozengeTone } from './Lozenge';

const TONE: Record<ReadinessStatus, LozengeTone> = {
  ready: 'success',
  attention: 'warning',
  blocked: 'danger',
};

const ICON: Record<ReadinessStatus, IconName> = {
  ready: 'success',
  attention: 'warning',
  blocked: 'error',
};

const SHORT_LABEL: Record<ReadinessStatus, string> = {
  ready: 'Ready for review',
  attention: 'Needs attention',
  blocked: 'Not ready',
};

export function ReadinessLozenge({ status }: { status: ReadinessStatus }) {
  return <Lozenge tone={TONE[status]}>{SHORT_LABEL[status]}</Lozenge>;
}

/** The verdict a QA reviewer reads first, as a Jira section message. */
export function ReadinessMessage({ readiness }: { readiness: ReadinessResult }) {
  return (
    <div className={`message message-${TONE[readiness.status]}`}>
      <Icon name={ICON[readiness.status]} />
      <div className="message-body">
        <h2 className="message-title" id="readiness-heading">
          {READINESS_LABEL[readiness.status]}
        </h2>
        <p>{readiness.headline}</p>
      </div>
    </div>
  );
}

/** Failing gates first, each saying what is wrong and where. Passing gates share one line. */
export function ReadinessChecks({ readiness }: { readiness: ReadinessResult }) {
  const failing = readiness.checks.filter((check) => !check.passed);
  const passing = readiness.checks.filter((check) => check.passed);
  return (
    <ul className="checks" aria-label="Approval readiness gates">
      {failing.map((check) => {
        const blocker = check.severity === 'blocker';
        return (
          <li key={check.id} className="check">
            <Icon name={blocker ? 'error' : 'warning'} />
            <span className="check-copy">{check.detail}</span>
            <Lozenge tone={blocker ? 'danger' : 'warning'}>{blocker ? 'Blocker' : 'Warning'}</Lozenge>
          </li>
        );
      })}
      {passing.length > 0 && (
        <li className="check">
          <Icon name="success" />
          <span className="check-copy subtle">{passing.map((check) => check.label).join('. ')}.</span>
        </li>
      )}
    </ul>
  );
}
