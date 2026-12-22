import { useRef, useState } from 'react';
import type { Analysis, Category, CategoryAnalysis, GraphNode } from '@engine/types';
import { openIssue } from '../lib/host';
import { summaryWithoutKey } from '../lib/text';
import { AssessmentForm, type SaveAssessment } from './AssessmentForm';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Lozenge } from './Lozenge';

type AreaState = 'silent' | 'gap' | 'covered' | 'optional';

const STATE_ICON: Record<AreaState, IconName> = {
  silent: 'warning',
  gap: 'missing',
  covered: 'success',
  optional: 'optional',
};

/**
 * The impact graph as a tree: the change, the impact areas it touches, and the
 * records linked in each area. Blind spots come first and are assessed in place,
 * so the map is also the worklist.
 */
export function ImpactMap({ analysis, onSave }: { analysis: Analysis; onSave: SaveAssessment }) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const triggers = useRef(new Map<Category, HTMLButtonElement>());

  const areas = analysis.categories.filter((area) => area.required || area.nodes.length > 0);
  const open = areas.filter((area) => isOpen(area));
  const done = areas.filter((area) => !isOpen(area));

  function closeForm(category: Category) {
    setEditing(null);
    requestAnimationFrame(() => triggers.current.get(category)?.focus());
  }

  return (
    <div className="map">
      <div className="map-root">
        <strong>{analysis.change.key}</strong>
        <span>{analysis.change.changeTypeLabel}</span>
      </div>
      <ul className="map-areas">
        {[...open, ...done].map((area) => {
          const state = areaState(area);
          const selected = area.nodes.find((node) => node.key === selectedKey);
          return (
            <li key={area.category} className={`area area-${state}`}>
              <div className="area-row">
                <span className="area-node">
                  <Icon name={STATE_ICON[state]} />
                </span>
                <div className="area-copy">
                  <span className="area-name">{area.label}</span>
                  <span className="area-status">{statusText(area, state)}</span>
                </div>
                <div className={`area-records${area.nodes.length === 0 ? ' area-records-none' : ''}`}>
                  {area.nodes.length === 0 ? (
                    <span className="subtle">No linked record</span>
                  ) : (
                    area.nodes.map((node) => (
                      <button
                        key={node.key}
                        type="button"
                        className="record"
                        title={node.summary}
                        aria-expanded={selected?.key === node.key}
                        onClick={() => setSelectedKey(selected?.key === node.key ? null : node.key)}
                      >
                        {node.key}
                      </button>
                    ))
                  )}
                </div>
                <Button
                  ref={(element: HTMLButtonElement | null) => {
                    if (element) {
                      triggers.current.set(area.category, element);
                    } else {
                      triggers.current.delete(area.category);
                    }
                  }}
                  compact
                  appearance={isOpen(area) ? 'default' : 'subtle'}
                  aria-expanded={editing === area.category}
                  aria-label={`${area.assessment ? 'Edit' : 'Assess'} ${area.label}`}
                  onClick={() => setEditing(editing === area.category ? null : area.category)}
                >
                  {area.assessment ? 'Edit' : 'Assess'}
                </Button>
              </div>
              {isOpen(area) && <p className="area-why">{area.whyRequired}</p>}
              {selected && <RecordDetail node={selected} onClose={() => setSelectedKey(null)} />}
              {editing === area.category && (
                <AssessmentForm
                  category={area}
                  onSave={onSave}
                  onClose={() => closeForm(area.category)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RecordDetail({ node, onClose }: { node: GraphNode; onClose: () => void }) {
  return (
    <div className="record-detail" role="region" aria-label={`Details for ${node.key}`}>
      <div className="record-detail-copy">
        <span>
          <strong>{node.key}</strong> {summaryWithoutKey(node.key, node.summary)}
        </span>
        <span className="record-detail-meta">
          <Lozenge>{node.status}</Lozenge>
          {node.source === 'jira' ? (
            <button type="button" className="link" onClick={() => void openIssue(node.key)}>
              Open {node.key}
            </button>
          ) : (
            <span className="subtle">Demo record, not in Jira</span>
          )}
        </span>
      </div>
      <Button appearance="subtle" compact className="button-icon" aria-label="Close details" onClick={onClose}>
        <Icon name="close" />
      </Button>
    </div>
  );
}

function isOpen(area: CategoryAnalysis): boolean {
  return area.required && !area.covered;
}

function areaState(area: CategoryAnalysis): AreaState {
  if (isOpen(area)) {
    return area.silentLink ? 'silent' : 'gap';
  }
  return area.required || area.assessment ? 'covered' : 'optional';
}

function statusText(area: CategoryAnalysis, state: AreaState): string {
  if (state === 'optional') {
    return 'Not required for this change';
  }
  if (state === 'covered') {
    return area.status === 'not-impacted' ? 'Not impacted' : 'Impacted';
  }
  return area.assessment ? 'Rationale missing' : 'Not assessed';
}
