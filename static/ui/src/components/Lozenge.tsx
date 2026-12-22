import type { ReactNode } from 'react';

export type LozengeTone = 'neutral' | 'information' | 'success' | 'warning' | 'danger';

/** A short status word, styled like Jira's status lozenge. Never use it for counts. */
export function Lozenge({ tone = 'neutral', children }: { tone?: LozengeTone; children: ReactNode }) {
  return <span className={`lozenge lozenge-${tone}`}>{children}</span>;
}
