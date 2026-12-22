import type { RiskBand } from '@engine/types';
import { Icon } from './Icon';

const LABEL: Record<RiskBand, string> = { high: 'High', medium: 'Medium', low: 'Low' };

/** Risk band and score, drawn like a Jira priority: a directional icon, then the word. */
export function Risk({ band, score }: { band: RiskBand; score: number }) {
  return (
    <span className="risk">
      <Icon name={`risk-${band}`} />
      {LABEL[band]}
      <span className="risk-score">{score}</span>
    </span>
  );
}
