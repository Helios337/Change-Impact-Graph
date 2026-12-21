import type {
  ChangeSummary,
  EvidenceJiraMatch,
  EvidenceLevel,
  EvidenceMatchField,
  EvidenceProvenance,
  EvidenceRecord,
  EvidenceSource,
  EvidenceSuggestion,
  ExternalEvidence,
  GraphNode,
  Kind,
} from './types';

/**
 * Public evidence is a separate signal layer. It is matched to the change with
 * explicit terms from a checked-in snapshot and never changes the Jira risk score.
 */
export const EVIDENCE_DISCLAIMER =
  'Public evidence signal only; not a causal determination or regulatory conclusion.';

export const EVIDENCE_SOURCE_LABEL: Record<EvidenceSource, string> = {
  'openfda-recall': 'FDA recall',
  'openfda-shortage': 'FDA shortage',
};

export const EVIDENCE_SUGGESTION_LABEL: Record<EvidenceSuggestion, string> = {
  supplier: 'Supplier',
  stability: 'Stability',
  regulatory: 'Regulatory',
  labeling: 'Labeling',
  quality: 'Quality',
  'batch-record': 'Batch record',
  validation: 'Validation',
  documentation: 'Documentation',
};

export type MatchEvidenceInput = {
  change: Pick<ChangeSummary, 'key' | 'summary' | 'description'>;
  nodes: GraphNode[];
  records: EvidenceRecord[];
  fetchedAt: string;
  depthByNode?: Record<string, number>;
};

export type MatchEvidenceResult = {
  matches: ExternalEvidence[];
  warnings: string[];
};

export type EvidenceValidation = {
  valid: boolean;
  warnings: string[];
};

const MATCH_FIELDS: EvidenceMatchField[] = [
  'product',
  'ingredient',
  'company',
  'manufacturer',
];

const LEVEL_RANK: Record<EvidenceLevel, number> = { high: 3, medium: 2, low: 1 };
const LEVELS = new Set<EvidenceLevel>(['low', 'medium', 'high']);

const SOURCE_ENDPOINT: Record<EvidenceSource, string> = {
  'openfda-recall': 'https://api.fda.gov/drug/enforcement.json',
  'openfda-shortage': 'https://api.fda.gov/drug/shortages.json',
};

const SUGGESTIONS = new Set<EvidenceSuggestion>(
  Object.keys(EVIDENCE_SUGGESTION_LABEL) as EvidenceSuggestion[],
);

/**
 * Conservative alias groups. Each group is matched as a whole phrase, never as
 * a raw substring, so "MCC" inside an unrelated word cannot match.
 */
const ALIAS_GROUPS: string[][] = [
  ['microcrystalline cellulose', 'avicel', 'avicel ph 102'],
  ['metformin hydrochloride', 'metformin hcl'],
  [
    'metformin hydrochloride extended release',
    'metformin er',
    'metformin extended release',
  ],
];

const EXCLUDED_CONTEXT_KINDS = new Set<Kind>([
  'change',
  'capa',
  'deviation',
  'unclassified',
]);

/**
 * Conservative normalization: lowercase, strip punctuation, split number-letter
 * boundaries, collapse spaces. Matching is phrase-based, so case and whitespace
 * differences do not matter.
 */
export function normalizeEvidenceText(value: string): string {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/([0-9])([a-z])/g, '$1 $2')
    .replace(/([a-z])([0-9])/g, '$1 $2')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function isEvidenceSuggestion(value: unknown): value is EvidenceSuggestion {
  return typeof value === 'string' && SUGGESTIONS.has(value as EvidenceSuggestion);
}

/**
 * Strict validation for a checked-in record. Required fields, official openFDA
 * URL, provenance and match terms are all checked. Optional suggestion values
 * produce warnings without discarding an otherwise usable record.
 */
export function validateEvidenceRecord(value: unknown): EvidenceValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  try {
    if (!isObject(value)) {
      return { valid: false, warnings: ['Evidence record is not an object.'] };
    }

    const record = value as Partial<EvidenceRecord>;
    const label = typeof record.id === 'string' && record.id ? record.id : 'unknown record';
    const error = (message: string) => errors.push(`${label}: ${message}`);

    if (!isNonEmptyString(record.id)) {
      error('missing id.');
    }
    if (!isEvidenceSource(record.source)) {
      error('source must be openfda-recall or openfda-shortage.');
    }
    for (const field of ['title', 'summary', 'url'] as const) {
      if (!isNonEmptyString(record[field])) {
        error(`missing ${field}.`);
      }
    }
    if (record.publishedAt !== undefined && !isIsoDate(record.publishedAt)) {
      error('publishedAt must be an ISO date (YYYY-MM-DD).');
    }
    if (!isEvidenceLevel(record.relevance)) {
      error('relevance must be low, medium or high.');
    }

    if (!isObject(record.matchTerms)) {
      error('missing matchTerms.');
    } else {
      let termCount = 0;
      for (const field of MATCH_FIELDS) {
        const terms = record.matchTerms[field];
        if (terms === undefined) {
          continue;
        }
        if (!Array.isArray(terms)) {
          error(`matchTerms.${field} must be an array.`);
          continue;
        }
        for (const term of terms) {
          if (!isNonEmptyString(term) || normalizeEvidenceText(term).length < 3) {
            error(`matchTerms.${field} has an empty or too-short term.`);
            continue;
          }
          termCount += 1;
        }
      }
      if (termCount === 0) {
        error('matchTerms has no usable term.');
      }
    }

    if (!isObject(record.provenance)) {
      error('missing provenance.');
    } else {
      const provenance = record.provenance as Partial<EvidenceProvenance>;
      if (provenance.source !== 'openFDA') {
        error('provenance.source must be openFDA.');
      }
      if (!isNonEmptyString(provenance.endpoint)) {
        error('provenance.endpoint is missing.');
      }
      if (!isNonEmptyString(provenance.query)) {
        error('provenance.query is missing.');
      }
      if (!isIsoDate(provenance.retrievedAt)) {
        error('provenance.retrievedAt must be an ISO date (YYYY-MM-DD).');
      }
    }

    if (isEvidenceSource(record.source) && isNonEmptyString(record.url)) {
      const url = parseUrl(record.url);
      const endpoint = SOURCE_ENDPOINT[record.source];
      if (!url || url.protocol !== 'https:' || url.hostname !== 'api.fda.gov') {
        error('url must be an official https://api.fda.gov URL.');
      } else if (url.pathname !== new URL(endpoint).pathname) {
        error(`url path must be ${new URL(endpoint).pathname}.`);
      }
      if (isNonEmptyString(record.id) && !record.url.includes(sourceIdentifier(record))) {
        error('url must include the source record id.');
      }
    }

    if (isEvidenceSource(record.source) && isObject(record.provenance)) {
      const provenance = record.provenance as Partial<EvidenceProvenance>;
      if (isNonEmptyString(provenance.endpoint)) {
        const endpoint = parseUrl(provenance.endpoint);
        const expected = SOURCE_ENDPOINT[record.source];
        if (
          !endpoint ||
          endpoint.protocol !== 'https:' ||
          endpoint.hostname !== 'api.fda.gov' ||
          endpoint.pathname !== new URL(expected).pathname
        ) {
          error(`provenance.endpoint must be ${expected}.`);
        }
      }
      if (isNonEmptyString(provenance.query) && isNonEmptyString(record.id)) {
        if (!provenance.query.includes(sourceIdentifier(record))) {
          error('provenance.query must include the source record id.');
        }
      }
    }

    if (record.suggestedCategories !== undefined) {
      if (!Array.isArray(record.suggestedCategories)) {
        warnings.push(`${label}: suggestedCategories must be an array.`);
      } else {
        for (const suggestion of record.suggestedCategories) {
          if (!isEvidenceSuggestion(suggestion)) {
            warnings.push(`${label}: unknown suggested category "${String(suggestion)}".`);
          }
        }
      }
    }

    return { valid: errors.length === 0, warnings: [...errors, ...warnings] };
  } catch {
    return { valid: false, warnings: ['Evidence record could not be read.'] };
  }
}

export function matchEvidence(input: MatchEvidenceInput): ExternalEvidence[] {
  return matchEvidenceWithWarnings(input).matches;
}

export function matchEvidenceWithWarnings(input: MatchEvidenceInput): MatchEvidenceResult {
  const warnings: string[] = [];
  const context = buildEvidenceContext(input.change, input.nodes, input.depthByNode);
  const matches: ExternalEvidence[] = [];
  const seen = new Set<string>();

  for (const [index, record] of (input.records ?? []).entries()) {
    const validation = validateEvidenceRecord(record);
    if (!validation.valid) {
      warnings.push(
        ...validation.warnings.map(
          (warning) => `Evidence record ${index + 1} skipped: ${warning}`,
        ),
      );
      continue;
    }
    warnings.push(...validation.warnings);

    try {
      if (seen.has(record.id)) {
        warnings.push(`Evidence record ${record.id} is duplicated and was skipped.`);
        continue;
      }

      const matchedOn: string[] = [];
      const matchedJiraContext: EvidenceJiraMatch[] = [];
      const contextKeys = new Set<string>();
      const fields = new Set<EvidenceMatchField>();

      for (const field of MATCH_FIELDS) {
        for (const term of record.matchTerms[field] ?? []) {
          for (const variant of termVariants(term)) {
            for (const item of context) {
              if (!containsPhrase(item.text, variant)) {
                continue;
              }
              const label = `${field}: ${term.trim()}`;
              if (!matchedOn.includes(label)) {
                matchedOn.push(label);
              }
              fields.add(field);
              const contextKey = `${field}|${term.trim()}|${item.key}`;
              if (!contextKeys.has(contextKey)) {
                contextKeys.add(contextKey);
                matchedJiraContext.push({
                  key: item.key,
                  summary: item.summary,
                  field,
                  term: term.trim(),
                  matchedTerm: variant,
                });
              }
            }
          }
        }
      }

      if (matchedOn.length === 0) {
        continue;
      }

      const confidence = confidenceFor(fields);
      const suggestedCategories = (record.suggestedCategories ?? []).filter(isEvidenceSuggestion);
      seen.add(record.id);
      matches.push({
        id: record.id,
        source: record.source,
        title: record.title,
        summary: record.summary,
        url: record.url,
        publishedAt: record.publishedAt,
        fetchedAt: input.fetchedAt,
        relevance: confidence === 'low' ? 'low' : record.relevance,
        matchedOn,
        matchedJiraContext,
        suggestedCategories,
        confidence,
        provenance: record.provenance,
        disclaimer: EVIDENCE_DISCLAIMER,
      });
    } catch {
      // One malformed record must never break the Jira analysis.
      warnings.push(`Evidence record ${index + 1} could not be matched and was skipped.`);
    }
  }

  return {
    matches: matches.sort(
      (a, b) =>
        LEVEL_RANK[b.relevance] - LEVEL_RANK[a.relevance] ||
        LEVEL_RANK[b.confidence] - LEVEL_RANK[a.confidence] ||
        (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '') ||
        a.id.localeCompare(b.id),
    ),
    warnings,
  };
}

type EvidenceContext = {
  key: string;
  summary: string;
  text: string;
};

function buildEvidenceContext(
  change: Pick<ChangeSummary, 'key' | 'summary' | 'description'>,
  nodes: GraphNode[],
  depthByNode?: Record<string, number>,
): EvidenceContext[] {
  const context: EvidenceContext[] = [
    {
      key: change.key,
      summary: change.summary,
      text: normalizeEvidenceText([change.summary, change.description].filter(Boolean).join(' ')),
    },
  ];

  for (const node of nodes) {
    if (node.key === change.key || EXCLUDED_CONTEXT_KINDS.has(node.kind)) {
      continue;
    }
    // Only direct links are product context. Records reached through history or
    // an outcome are not allowed to create an accidental product match.
    if (depthByNode && (depthByNode[node.key] ?? Number.POSITIVE_INFINITY) > 1) {
      continue;
    }
    context.push({
      key: node.key,
      summary: node.summary,
      text: normalizeEvidenceText([node.summary, node.description].filter(Boolean).join(' ')),
    });
  }

  return context;
}

function termVariants(term: string): string[] {
  const normalized = normalizeEvidenceText(term);
  const group = ALIAS_GROUPS.find((items) => items.includes(normalized));
  const variants = group ? [...group].sort((a, b) => b.length - a.length) : [normalized];
  return [...new Set(variants.map(normalizeEvidenceText).filter(Boolean))];
}

function containsPhrase(haystack: string, term: string): boolean {
  if (term.length < 3) {
    return false;
  }
  return ` ${haystack} `.includes(` ${term} `);
}

function confidenceFor(fields: Set<EvidenceMatchField>): EvidenceLevel {
  if (fields.size >= 2) {
    return 'high';
  }
  if (fields.has('product') || fields.has('ingredient')) {
    return 'medium';
  }
  return 'low';
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isEvidenceSource(value: unknown): value is EvidenceSource {
  return value === 'openfda-recall' || value === 'openfda-shortage';
}

function isEvidenceLevel(value: unknown): value is EvidenceLevel {
  return typeof value === 'string' && LEVELS.has(value as EvidenceLevel);
}

function sourceIdentifier(record: Partial<EvidenceRecord>): string {
  if (
    record.source === 'openfda-shortage' &&
    typeof record.id === 'string' &&
    record.id.startsWith('SHORTAGE-')
  ) {
    return record.id.slice('SHORTAGE-'.length);
  }
  return typeof record.id === 'string' ? record.id : '';
}

function isIsoDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}
