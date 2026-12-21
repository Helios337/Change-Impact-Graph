import type { Analysis, Category, CategoryAnalysis, GraphNode } from '@engine/types';

type ImpactMapProps = {
  analysis: Analysis;
  selectedKey: string | null;
  onSelect: (key: string) => void;
};

type ClusterState = 'covered' | 'silent' | 'gap' | 'optional';

const SHORT_LABELS: Record<Category, string> = {
  risk: 'Risk',
  documentation: 'Docs',
  training: 'Training',
  validation: 'Validation',
  equipment: 'Equipment',
  supplier: 'Supplier',
  stability: 'Stability',
  regulatory: 'Regulatory',
  labeling: 'Labeling',
  'batch-record': 'Batch rec',
};

/** Theme-aware colours. SVG attributes cannot read CSS variables, so these go in style props. */
const STATE_COLOR: Record<ClusterState, string> = {
  covered: 'var(--green-bold)',
  silent: 'var(--amber-bold)',
  gap: 'var(--slate-bold)',
  optional: 'var(--purple)',
};
const RING = 'var(--surface-sunken)';

const STATE_LABEL: Record<ClusterState, string> = {
  covered: 'covered',
  silent: 'linked but unassessed',
  gap: 'blind spot',
  optional: 'linked, not required',
};

const WIDTH = 540;
const HEIGHT = 420;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const RADIUS_X = 190;
const RADIUS_Y = 145;

export function ImpactMap({ analysis, selectedKey, onSelect }: ImpactMapProps) {
  const clusters = analysis.categories.filter(
    (category) => category.required || category.nodes.length > 0,
  );
  const priorWithOutcomes = analysis.history.filter((prior) => prior.outcomes.length > 0);
  const historyLabel =
    priorWithOutcomes.length > 0
      ? `${priorWithOutcomes.length} prior CAPA${priorWithOutcomes.length === 1 ? '' : 's'}: ${priorWithOutcomes[0].key}`
      : `${analysis.history.length} prior change${analysis.history.length === 1 ? '' : 's'}`;

  return (
    <div>
      <svg
        className="map-svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="group"
        aria-label={`Impact map for ${analysis.change.key}: ${analysis.graph.nodes.length} issues across ${clusters.length} categories`}
      >
        {clusters.map((cluster, index) => {
          const angle = (index / clusters.length) * Math.PI * 2 - Math.PI / 2;
          const x = CENTER_X + Math.cos(angle) * RADIUS_X;
          const y = CENTER_Y + Math.sin(angle) * RADIUS_Y;
          return (
            <line
              key={`spoke-${cluster.category}`}
              x1={CENTER_X}
              y1={CENTER_Y}
              x2={x}
              y2={y}
              style={{ stroke: 'var(--border-strong)' }}
              strokeWidth="1"
              strokeDasharray="2 4"
              aria-hidden="true"
            />
          );
        })}

        {clusters.map((cluster, index) => {
          const angle = (index / clusters.length) * Math.PI * 2 - Math.PI / 2;
          const state = clusterState(cluster);
          const color = STATE_COLOR[state];
          const x = CENTER_X + Math.cos(angle) * RADIUS_X;
          const y = CENTER_Y + Math.sin(angle) * RADIUS_Y;
          const labelY = y < CENTER_Y ? 26 : -20;
          const visible = cluster.nodes.slice(0, 3);
          const overflow = cluster.nodes.length - visible.length;

          return (
            <g key={cluster.category}>
              {visible.map((node, nodeIndex) => {
                const spread = 30;
                const perpendicular = angle + Math.PI / 2;
                const offset = (nodeIndex - (visible.length - 1) / 2) * spread;
                const nodeX =
                  x + Math.cos(angle) * 34 + Math.cos(perpendicular) * offset;
                const nodeY =
                  y + Math.sin(angle) * 34 + Math.sin(perpendicular) * offset;
                return (
                  <g key={node.key}>
                    <line
                      x1={x}
                      y1={y}
                      x2={nodeX}
                      y2={nodeY}
                      style={{ stroke: color }}
                      strokeWidth="1"
                      strokeOpacity="0.45"
                      aria-hidden="true"
                    />
                    <RecordNode
                      node={node}
                      x={nodeX}
                      y={nodeY}
                      color={color}
                      state={state}
                      selected={selectedKey === node.key}
                      onSelect={onSelect}
                    />
                  </g>
                );
              })}

              <g transform={`translate(${x} ${y})`}>
                {state === 'silent' ? (
                  <rect
                    x={-10}
                    y={-10}
                    width={20}
                    height={20}
                    rx={2}
                    transform="rotate(45)"
                    style={{ fill: color, stroke: RING }}
                    strokeWidth="1"
                  />
                ) : state === 'optional' ? (
                  <rect
                    x={-12}
                    y={-12}
                    width={24}
                    height={24}
                    rx={4}
                    style={{ fill: color, stroke: RING }}
                    strokeWidth="1"
                  />
                ) : (
                  <circle
                    r={13}
                    style={{
                      fill: state === 'gap' ? 'var(--surface)' : color,
                      stroke: state === 'gap' ? color : RING,
                    }}
                    strokeWidth={state === 'gap' ? 1.5 : 1}
                    strokeDasharray={state === 'gap' ? '3 2' : undefined}
                  />
                )}
                <text
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="9"
                  fontWeight="700"
                  style={{ fill: state === 'gap' ? 'var(--muted)' : 'var(--text-inverse)' }}
                >
                  {cluster.nodes.length > 0
                    ? cluster.nodes.length
                    : cluster.covered
                      ? 'ok'
                      : '?'}
                </text>
                <text
                  className="category-label"
                  y={labelY}
                  style={{ fill: state === 'gap' ? 'var(--text)' : 'var(--muted)' }}
                >
                  {SHORT_LABELS[cluster.category]}
                </text>
                {overflow > 0 && (
                  <text
                    className="category-label"
                    y={labelY + 10}
                    style={{ fill: 'var(--muted)' }}
                  >
                    +{overflow} more
                  </text>
                )}
              </g>
            </g>
          );
        })}

        <g>
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            r={36}
            style={{ fill: 'var(--root-fill)', stroke: RING }}
            strokeWidth="3"
          />
          <text x={CENTER_X} y={CENTER_Y - 2} className="root-label" fontSize="11">
            {analysis.change.key}
          </text>
          <text x={CENTER_X} y={CENTER_Y + 13} className="root-sub">
            {analysis.change.changeTypeLabel.replace(' change', '')}
          </text>
        </g>

        {analysis.history.length > 0 && (
          <g transform="translate(14 14)">
            <rect
              width="168"
              height="24"
              rx="12"
              style={{ fill: 'var(--red-soft)', stroke: 'var(--red-border)' }}
            />
            <circle cx="13" cy="12" r="3" style={{ fill: 'var(--red-bold)' }} />
            <text x="23" y="16" fontSize="9" fontWeight="700" style={{ fill: 'var(--red-strong)' }}>
              {trim(historyLabel, 26)}
            </text>
          </g>
        )}
      </svg>

      <div className="legend" aria-label="Map legend">
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: STATE_COLOR.covered }} />
          Covered
        </span>
        <span className="legend-item">
          <span
            className="legend-swatch"
            style={{ background: STATE_COLOR.silent, borderRadius: 2, transform: 'rotate(45deg)' }}
          />
          Linked, unassessed
        </span>
        <span className="legend-item">
          <span className="legend-swatch legend-swatch-gap" style={{ borderColor: STATE_COLOR.gap }} />
          Blind spot
        </span>
        <span className="legend-item">
          <span
            className="legend-swatch"
            style={{ background: STATE_COLOR.optional, borderRadius: 2 }}
          />
          Optional link
        </span>
      </div>
    </div>
  );
}

type RecordNodeProps = {
  node: GraphNode;
  x: number;
  y: number;
  color: string;
  state: ClusterState;
  selected: boolean;
  onSelect: (key: string) => void;
};

/** Selecting a node shows its details below the map; the detail card links to Jira. */
function RecordNode({ node, x, y, color, state, selected, onSelect }: RecordNodeProps) {
  const activate = () => onSelect(node.key);

  return (
    <g
      className={`map-node${selected ? ' selected' : ''}`}
      transform={`translate(${x} ${y})`}
      tabIndex={0}
      role="button"
      aria-label={`${node.key}: ${node.summary}. Status ${node.status}. ${STATE_LABEL[state]}.`}
      onClick={activate}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activate();
        }
      }}
    >
      <title>{`${node.key} - ${node.summary} (${node.status})`}</title>
      <circle className="node-hit" r={10} fill="transparent" />
      <circle r={6.5} style={{ fill: color, stroke: RING }} strokeWidth="1.5" />
      <text className="node-label" y={15}>
        {trim(node.key, 12)}
      </text>
    </g>
  );
}

function clusterState(cluster: CategoryAnalysis): ClusterState {
  if (!cluster.required) {
    return 'optional';
  }
  if (cluster.covered) {
    return 'covered';
  }
  return cluster.silentLink ? 'silent' : 'gap';
}

function trim(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 2)}..` : value;
}
