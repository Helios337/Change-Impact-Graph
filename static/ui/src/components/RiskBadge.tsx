import type { RiskAssessment } from '@engine/types';

export function RiskBadge({ risk }: { risk: RiskAssessment }) {
  const label =
    risk.band === 'high' ? 'High risk' : risk.band === 'medium' ? 'Medium risk' : 'Low risk';
  const mark = risk.band === 'high' ? '!' : risk.band === 'medium' ? '~' : 'ok';
  const detail = [
    `Risk score ${risk.score}/100`,
    `${risk.factors.silentLinks} silent links`,
    `${risk.factors.uncoveredCategories} uncovered required categories`,
    `${risk.factors.openDeviations} open deviations`,
    `${risk.factors.historyFlags} similar prior changes`,
    risk.formula,
  ].join('. ');

  return (
    <span className={`risk risk-${risk.band}`} title={detail} aria-label={`${label}. ${detail}`}>
      <span className="risk-mark" aria-hidden="true">
        {mark}
      </span>
      {label}
      <span className="risk-score">{risk.score}</span>
    </span>
  );
}
