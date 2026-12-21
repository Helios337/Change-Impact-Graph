import { EVIDENCE_DISCLAIMER, EVIDENCE_SOURCE_LABEL, EVIDENCE_SUGGESTION_LABEL } from './evidence';
import { READINESS_LABEL } from './readiness';
import type { Analysis } from './types';

/**
 * Deterministic draft. No LLM: every line is derived from the graph and the
 * recorded assessments, and every claim cites an issue key.
 */
export function buildAssessmentDraft(analysis: Analysis): string {
  const lines: string[] = [];
  const { change, coverage, risk } = analysis;

  lines.push(`# Change impact assessment draft: ${change.key}`);
  lines.push('');
  lines.push(`Change: ${change.summary}`);
  lines.push(`Type: ${change.changeTypeLabel}`);
  lines.push(`Status: ${change.status}`);
  lines.push(
    `Coverage: ${coverage.covered}/${coverage.total} required categories (${coverage.percent}%)`,
  );
  lines.push(`Risk: ${risk.band} (${risk.score}/100)`);
  lines.push(`Readiness: ${READINESS_LABEL[analysis.readiness.status]} - ${analysis.readiness.headline}`);
  lines.push('');

  lines.push('## Approval readiness gates');
  for (const check of analysis.readiness.checks) {
    const mark = check.passed ? 'PASS' : check.severity === 'blocker' ? 'BLOCKER' : 'WARNING';
    lines.push(`- [${mark}] ${check.label}: ${check.detail}`);
  }
  lines.push('');

  lines.push('## Impacted areas');
  const impacted = analysis.categories.filter(
    (category) => category.required && category.status === 'impacted',
  );
  if (impacted.length === 0) {
    lines.push('- None recorded as impacted yet.');
  } else {
    for (const category of impacted) {
      const evidence = category.nodes.map((node) => node.key).join(', ') || 'no linked record';
      const rationale = category.assessment?.rationale.trim() || 'No rationale recorded.';
      lines.push(`- ${category.label}: ${rationale} (evidence: ${evidence})`);
    }
  }
  lines.push('');

  lines.push('## Recorded as not impacted');
  const notImpacted = analysis.categories.filter(
    (category) => category.required && category.status === 'not-impacted',
  );
  if (notImpacted.length === 0) {
    lines.push('- None recorded.');
  } else {
    for (const category of notImpacted) {
      const evidence = category.nodes.map((node) => node.key).join(', ') || 'no linked record';
      lines.push(
        `- ${category.label}: ${category.assessment?.rationale ?? 'No rationale.'} (evidence: ${evidence})`,
      );
    }
  }
  lines.push('');

  lines.push('## Blind spots');
  if (analysis.blindSpots.length === 0) {
    lines.push('- All required categories are covered.');
  } else {
    for (const gap of analysis.blindSpots) {
      const reason =
        gap.reason === 'missing-rationale'
          ? 'recorded as not impacted without a rationale'
          : gap.hasLinkedRecord
            ? `linked record exists (${gap.linkedNodeKeys.join(', ')}) but nobody assessed it`
            : 'no linked record and no assessment';
      lines.push(`- ${gap.label}: ${reason}. Why required: ${gap.whyRequired}`);
    }
  }
  lines.push('');

  lines.push('## Relevant history');
  if (analysis.history.length === 0) {
    lines.push('- No similar closed changes found in the linked graph.');
  } else {
    for (const prior of analysis.history) {
      const outcomes =
        prior.outcomes.map((outcome) => `${outcome.key} (${outcome.summary})`).join(', ') ||
        'no linked deviation or CAPA';
      lines.push(
        `- ${prior.key}: ${prior.summary} (${Math.round(prior.score * 100)}% overlap; shared: ${prior.sharedNodes.join(', ')}; outcomes: ${outcomes})`,
      );
    }
  }
  lines.push('');

  lines.push('## Public evidence signals');
  lines.push('');
  const evidence = analysis.externalEvidence ?? [];
  if (evidence.length === 0) {
    lines.push('- No matching public evidence found in the checked-in snapshot.');
  } else {
    lines.push(
      `Source: ${analysis.evidenceMeta?.label ?? 'Public FDA snapshot'} retrieved ${
        analysis.evidenceMeta?.retrievedAt ?? 'unknown'
      }. These signals are separate from Jira records and do not change the risk score.`,
    );
    for (const item of evidence) {
      lines.push(
        `- ${EVIDENCE_SOURCE_LABEL[item.source]} ${item.id}: ${item.title}`,
      );
      lines.push(
        `  Matched on: ${item.matchedOn.join('; ')}. Relevance: ${item.relevance}. Match confidence: ${item.confidence}.`,
      );
      lines.push(`  Source ID: ${item.id}; retrieved: ${item.provenance.retrievedAt}.`);
      for (const context of item.matchedJiraContext) {
        const alias =
          context.matchedTerm === context.term ? '' : ` via "${context.matchedTerm}"`;
        lines.push(
          `  Matched Jira context: ${context.key} "${context.summary}" (${context.field}: ${context.term}${alias}).`,
        );
      }
      if (item.suggestedCategories.length > 0) {
        const labels = item.suggestedCategories.map(
          (category) => EVIDENCE_SUGGESTION_LABEL[category],
        );
        lines.push(
          `  Suggested review areas: ${labels.join(', ')}. Suggestions only; not assessments and not part of the risk score.`,
        );
      }
      lines.push(`  Summary: ${item.summary}`);
      if (item.publishedAt) {
        lines.push(`  Published: ${item.publishedAt}`);
      }
      lines.push(`  Official source: ${item.url}`);
      lines.push('  Requires human review.');
    }
  }
  if (analysis.evidenceWarnings?.length) {
    lines.push(`Snapshot warnings: ${analysis.evidenceWarnings.join(' ')}`);
  }
  lines.push(`Disclaimer: ${EVIDENCE_DISCLAIMER}`);
  lines.push('');

  lines.push('## Recommended follow-ups');
  if (analysis.blindSpots.length === 0) {
    lines.push('- No required category is open. Review the recorded rationales before approval.');
  } else {
    for (const gap of analysis.blindSpots) {
      lines.push(`- Assess ${gap.label} and record the rationale and owner.`);
    }
  }
  lines.push('');
  lines.push(
    'Requires human review and approval. This draft is decision support, not a regulatory conclusion.',
  );

  return lines.join('\n');
}
