/**
 * Domain types for the impact engine.
 *
 * This module is intentionally free of Forge imports so the engine can be
 * unit-tested in milliseconds with Vitest.
 */

export type Kind =
  | 'change'
  | 'sop'
  | 'equipment'
  | 'supplier'
  | 'quality-agreement'
  | 'training'
  | 'validation'
  | 'stability'
  | 'regulatory'
  | 'labeling'
  | 'batch-record'
  | 'deviation'
  | 'capa'
  | 'risk-assessment'
  | 'unclassified';

export type NodeSource = 'jira' | 'confluence' | 'fixture';

export type GraphNode = {
  key: string;
  kind: Kind;
  summary: string;
  description?: string;
  status: string;
  url?: string;
  source: NodeSource;
  closedAt?: string;
  labels?: string[];
};

export type Edge = {
  from: string;
  to: string;
  linkType: string;
};

export type ChangeType =
  | 'supplier'
  | 'equipment'
  | 'process'
  | 'method'
  | 'document'
  | 'unknown';

export type Category =
  | 'risk'
  | 'documentation'
  | 'training'
  | 'validation'
  | 'equipment'
  | 'supplier'
  | 'stability'
  | 'regulatory'
  | 'labeling'
  | 'batch-record';

export type AssessmentStatus = 'impacted' | 'not-impacted' | 'not-assessed';

export type Assessment = {
  category: Category;
  status: AssessmentStatus;
  rationale: string;
  owner?: string;
  updatedBy: string;
  updatedAt: string;
};

export type ImpactGraph = {
  rootKey: string;
  nodes: GraphNode[];
  edges: Edge[];
  groups: Record<Category, GraphNode[]>;
  signals: GraphNode[];
  unclassified: GraphNode[];
  depthByNode: Record<string, number>;
  inaccessible: string[];
  truncated: boolean;
  missingRoot: boolean;
};

export type CategoryAnalysis = {
  category: Category;
  label: string;
  whyRequired: string;
  required: boolean;
  requiredBecause: 'always' | ChangeType;
  status: AssessmentStatus;
  covered: boolean;
  assessment?: Assessment;
  nodes: GraphNode[];
  silentLink: boolean;
};

export type BlindSpotReason = 'not-assessed' | 'missing-rationale';

export type BlindSpot = {
  category: Category;
  label: string;
  whyRequired: string;
  reason: BlindSpotReason;
  hasLinkedRecord: boolean;
  linkedNodeKeys: string[];
};

export type SimilarChange = {
  key: string;
  summary: string;
  status: string;
  closedAt?: string;
  score: number;
  sharedNodes: string[];
  outcomes: GraphNode[];
};

export type RiskBand = 'low' | 'medium' | 'high';

export type RiskAssessment = {
  band: RiskBand;
  score: number;
  factors: {
    silentLinks: number;
    uncoveredCategories: number;
    openDeviations: number;
    historyFlags: number;
  };
  formula: string;
};

export type ChangeSummary = {
  key: string;
  summary: string;
  description?: string;
  status: string;
  changeType: ChangeType;
  changeTypeLabel: string;
  url?: string;
};

export type EvidenceSource = 'openfda-recall' | 'openfda-shortage';

export type EvidenceLevel = 'low' | 'medium' | 'high';

export type EvidenceMatchField = 'product' | 'ingredient' | 'company' | 'manufacturer';

export type EvidenceSuggestion =
  | 'supplier'
  | 'stability'
  | 'regulatory'
  | 'labeling'
  | 'quality'
  | 'batch-record'
  | 'validation'
  | 'documentation';

/**
 * The exact Jira record and phrase that produced an evidence match. This keeps
 * the explanation auditable instead of reporting only a loose field label.
 */
export type EvidenceJiraMatch = {
  key: string;
  summary: string;
  field: EvidenceMatchField;
  term: string;
  matchedTerm: string;
};

/** The official endpoint and query used to select one checked-in record. */
export type EvidenceProvenance = {
  source: 'openFDA';
  endpoint: string;
  query: string;
  retrievedAt: string;
};

/**
 * A public evidence signal. This is deliberately separate from Jira nodes and
 * assessments: it never feeds the core risk score and never implies causation.
 */
export type ExternalEvidence = {
  id: string;
  source: EvidenceSource;
  title: string;
  summary: string;
  url: string;
  publishedAt?: string;
  fetchedAt: string;
  relevance: EvidenceLevel;
  matchedOn: string[];
  matchedJiraContext: EvidenceJiraMatch[];
  suggestedCategories: EvidenceSuggestion[];
  confidence: EvidenceLevel;
  provenance: EvidenceProvenance;
  disclaimer: string;
};

/** One curated record in the checked-in public-data snapshot. */
export type EvidenceRecord = {
  id: string;
  source: EvidenceSource;
  title: string;
  summary: string;
  url: string;
  publishedAt?: string;
  relevance: EvidenceLevel;
  matchTerms: {
    product?: string[];
    ingredient?: string[];
    company?: string[];
    manufacturer?: string[];
  };
  suggestedCategories?: EvidenceSuggestion[];
  provenance: EvidenceProvenance;
  company?: string;
  status?: string;
  classification?: string;
  reason?: string;
  productDescription?: string;
};

export type EvidenceSnapshotMeta = {
  label: string;
  retrievedAt: string;
  recordCount: number;
  disclaimer: string;
};

export type ReadinessStatus = 'ready' | 'attention' | 'blocked';

export type ReadinessCheckId =
  | 'coverage'
  | 'silent-links'
  | 'open-deviations'
  | 'history'
  | 'visibility';

/**
 * One gate on the way to QA approval review. A failing blocker makes the
 * change "blocked"; a failing warning only asks for attention.
 */
export type ReadinessCheck = {
  id: ReadinessCheckId;
  label: string;
  severity: 'blocker' | 'warning';
  passed: boolean;
  detail: string;
  keys: string[];
};

export type Readiness = {
  status: ReadinessStatus;
  headline: string;
  passed: number;
  total: number;
  checks: ReadinessCheck[];
};

export type Analysis = {
  mode: 'demo' | 'live';
  change: ChangeSummary;
  graph: ImpactGraph;
  requiredCategories: Category[];
  categories: CategoryAnalysis[];
  coverage: {
    covered: number;
    total: number;
    percent: number;
  };
  blindSpots: BlindSpot[];
  silentLinks: BlindSpot[];
  history: SimilarChange[];
  risk: RiskAssessment;
  readiness: Readiness;
  assessments: Assessment[];
  notes: string[];
  externalEvidence?: ExternalEvidence[];
  evidenceMeta?: EvidenceSnapshotMeta;
  evidenceWarnings?: string[];
};
