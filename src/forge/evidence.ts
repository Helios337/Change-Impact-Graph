import snapshot from '../fixtures/openfdaSnapshot.json';
import { EVIDENCE_DISCLAIMER, validateEvidenceRecord } from '../engine/evidence';
import type { EvidenceRecord, EvidenceSnapshotMeta } from '../engine/types';

export type EvidenceSnapshot = {
  records: EvidenceRecord[];
  meta: EvidenceSnapshotMeta;
  notes: string[];
  warnings: string[];
};

/**
 * The snapshot is checked in, so it works with no network. Validation here keeps
 * a malformed fixture from breaking the panel or the Rovo actions, and reports
 * every rejected record instead of hiding the failure.
 */
export function normalizeEvidenceSnapshot(raw: unknown): EvidenceSnapshot {
  const fallback: EvidenceSnapshot = {
    records: [],
    meta: {
      label: 'Public FDA snapshot',
      retrievedAt: 'unknown',
      recordCount: 0,
      disclaimer: EVIDENCE_DISCLAIMER,
    },
    notes: ['Public evidence snapshot unavailable. The Jira analysis is unchanged.'],
    warnings: ['Evidence snapshot is missing or not an object.'],
  };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }

  const value = raw as {
    meta?: Record<string, unknown>;
    records?: unknown;
  };
  const warnings: string[] = [];
  const records: EvidenceRecord[] = [];

  if (!Array.isArray(value.records)) {
    warnings.push('Snapshot records must be an array.');
  } else {
    for (const [index, item] of value.records.entries()) {
      const validation = validateEvidenceRecord(item);
      if (validation.valid) {
        records.push(item as EvidenceRecord);
        warnings.push(...validation.warnings);
      } else {
        warnings.push(
          ...validation.warnings.map(
            (warning) => `Snapshot record ${index + 1} rejected: ${warning}`,
          ),
        );
      }
    }
  }

  const meta = isObject(value.meta) ? value.meta : {};
  if (!isObject(value.meta)) {
    warnings.push('Snapshot meta is missing or not an object.');
  }

  const label = stringOr(meta.label, fallback.meta.label, 'meta.label', warnings);
  const retrievedAt = stringOr(
    meta.retrievedAt,
    fallback.meta.retrievedAt,
    'meta.retrievedAt',
    warnings,
  );
  if (!isIsoDate(retrievedAt)) {
    warnings.push('meta.retrievedAt must be an ISO date (YYYY-MM-DD).');
  }
  const disclaimer = stringOr(
    meta.disclaimer,
    EVIDENCE_DISCLAIMER,
    'meta.disclaimer',
    warnings,
  );
  if (meta.notLive !== true) {
    warnings.push('meta.notLive must be true for a checked-in snapshot.');
  }
  if (
    typeof meta.recordCount === 'number' &&
    Number.isFinite(meta.recordCount) &&
    meta.recordCount !== records.length
  ) {
    warnings.push(
      `meta.recordCount is ${meta.recordCount} but ${records.length} usable record(s) were loaded.`,
    );
  }

  const notes: string[] = [];
  if (records.length === 0) {
    notes.push('No usable public evidence records were loaded. The Jira analysis is unchanged.');
  } else {
    notes.push('Public FDA evidence comes from a checked-in snapshot, not a live API call.');
    notes.push('Public evidence is shown separately and does not change the risk score.');
  }
  if (warnings.length > 0) {
    notes.push('Some public evidence records were rejected. The Jira analysis is unchanged.');
  }

  return {
    records,
    meta: {
      label,
      retrievedAt,
      recordCount: records.length,
      disclaimer,
    },
    notes,
    warnings,
  };
}

export function getEvidenceSnapshot(): EvidenceSnapshot {
  return normalizeEvidenceSnapshot(snapshot);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function stringOr(
  value: unknown,
  fallback: string,
  field: string,
  warnings: string[],
): string {
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  warnings.push(`${field} is missing or empty.`);
  return fallback;
}

function isIsoDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}
