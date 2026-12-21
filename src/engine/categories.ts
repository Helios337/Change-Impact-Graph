import type { Category, ChangeType, Kind } from './types';

/**
 * Display and rule order. Keep this stable: UI layout and tests depend on it.
 */
export const CATEGORY_ORDER: Category[] = [
  'risk',
  'documentation',
  'training',
  'validation',
  'equipment',
  'supplier',
  'stability',
  'regulatory',
  'labeling',
  'batch-record',
];

export const CATEGORY_META: Record<Category, { label: string; whyRequired: string }> = {
  risk: {
    label: 'Risk assessment',
    whyRequired: 'Every change needs a documented risk assessment before approval.',
  },
  documentation: {
    label: 'Documentation / SOPs',
    whyRequired: 'Affected SOPs, specifications and work instructions must be identified.',
  },
  training: {
    label: 'Training',
    whyRequired: 'People who execute the changed process need current training records.',
  },
  validation: {
    label: 'Validation',
    whyRequired: 'Changes to process, equipment or suppliers can invalidate prior validation.',
  },
  equipment: {
    label: 'Equipment',
    whyRequired: 'Equipment used by the changed process must remain qualified and fit for use.',
  },
  supplier: {
    label: 'Supplier / quality agreement',
    whyRequired: 'Supplier changes require qualification and a current quality agreement.',
  },
  stability: {
    label: 'Stability',
    whyRequired: 'Material or process changes can affect the stability profile and shelf life.',
  },
  regulatory: {
    label: 'Regulatory',
    whyRequired: 'Filed commitments and variation obligations must be assessed by Regulatory Affairs.',
  },
  labeling: {
    label: 'Labeling',
    whyRequired: 'Changes to composition or source can affect the package insert and artwork.',
  },
  'batch-record': {
    label: 'Batch record',
    whyRequired: 'The master batch record must reflect the approved material, process and equipment.',
  },
};

export const ALWAYS_REQUIRED: Category[] = ['risk', 'documentation', 'training'];

/**
 * Demo heuristic, not regulatory advice. Edit this one table to match an SOP.
 */
export const REQUIRED_BY_CHANGE_TYPE: Record<ChangeType, Category[]> = {
  supplier: [
    'validation',
    'equipment',
    'supplier',
    'stability',
    'regulatory',
    'labeling',
    'batch-record',
  ],
  equipment: ['validation', 'equipment', 'regulatory', 'batch-record'],
  process: ['validation', 'stability', 'regulatory', 'labeling', 'batch-record'],
  method: ['regulatory', 'labeling'],
  document: [],
  unknown: [],
};

export const KIND_TO_CATEGORY: Partial<Record<Kind, Category>> = {
  sop: 'documentation',
  training: 'training',
  validation: 'validation',
  equipment: 'equipment',
  supplier: 'supplier',
  'quality-agreement': 'supplier',
  stability: 'stability',
  regulatory: 'regulatory',
  labeling: 'labeling',
  'batch-record': 'batch-record',
  'risk-assessment': 'risk',
};

const KNOWN_KINDS: Kind[] = [
  'change',
  'sop',
  'equipment',
  'supplier',
  'quality-agreement',
  'training',
  'validation',
  'stability',
  'regulatory',
  'labeling',
  'batch-record',
  'deviation',
  'capa',
  'risk-assessment',
];

const KNOWN_CHANGE_TYPES: ChangeType[] = [
  'supplier',
  'equipment',
  'process',
  'method',
  'document',
];

export const KIND_LABEL_PREFIX = 'kind-';
export const CHANGE_TYPE_LABEL_PREFIX = 'ctype-';

export function kindFromLabels(labels: string[] | undefined): Kind {
  const normalized = new Set((labels ?? []).map((label) => label.trim().toLowerCase()));
  for (const kind of KNOWN_KINDS) {
    if (normalized.has(`${KIND_LABEL_PREFIX}${kind}`)) {
      return kind;
    }
  }
  return 'unclassified';
}

export function changeTypeFromLabels(labels: string[] | undefined): ChangeType {
  const normalized = new Set((labels ?? []).map((label) => label.trim().toLowerCase()));
  for (const changeType of KNOWN_CHANGE_TYPES) {
    if (normalized.has(`${CHANGE_TYPE_LABEL_PREFIX}${changeType}`)) {
      return changeType;
    }
  }
  return 'unknown';
}

export function requiredCategories(changeType: ChangeType): Category[] {
  const specific = REQUIRED_BY_CHANGE_TYPE[changeType] ?? [];
  return CATEGORY_ORDER.filter(
    (category) => ALWAYS_REQUIRED.includes(category) || specific.includes(category),
  );
}

export function requiredBecause(
  changeType: ChangeType,
  category: Category,
): 'always' | ChangeType {
  return ALWAYS_REQUIRED.includes(category) ? 'always' : changeType;
}

export function categoryForKind(kind: Kind): Category | undefined {
  return KIND_TO_CATEGORY[kind];
}

export function changeTypeLabel(changeType: ChangeType): string {
  switch (changeType) {
    case 'supplier':
      return 'Supplier change';
    case 'equipment':
      return 'Equipment change';
    case 'process':
      return 'Process change';
    case 'method':
      return 'Method change';
    case 'document':
      return 'Document change';
    default:
      return 'Change type not set';
  }
}
