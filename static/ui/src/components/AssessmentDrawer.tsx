import { useEffect, useState } from 'react';
import type { AssessmentStatus, CategoryAnalysis } from '@engine/types';

type AssessmentDrawerProps = {
  category: CategoryAnalysis;
  onClose: () => void;
  onSave: (
    status: Exclude<AssessmentStatus, 'not-assessed'>,
    rationale: string,
    owner: string,
  ) => Promise<void>;
};

export function AssessmentDrawer({ category, onClose, onSave }: AssessmentDrawerProps) {
  const existing = category.assessment;
  const [status, setStatus] = useState<Exclude<AssessmentStatus, 'not-assessed'>>(
    existing?.status === 'not-impacted' ? 'not-impacted' : 'impacted',
  );
  const [rationale, setRationale] = useState(existing?.rationale ?? '');
  const [owner, setOwner] = useState(existing?.owner ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const canSave = status === 'impacted' || rationale.trim().length > 0;

  async function submit() {
    if (!canSave) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(status, rationale.trim(), owner.trim());
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not save the assessment. Try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="drawer-backdrop" role="presentation" onClick={onClose}>
      <div
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="assessment-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="drawer-heading">
          <div>
            <div className="eyebrow">Impact assessment</div>
            <h2 id="assessment-title">{category.label}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close"
            onClick={onClose}
            autoFocus
          >
            ×
          </button>
        </div>

        <p className="muted">{category.whyRequired}</p>

        <fieldset className="field-group">
          <legend>Is this area impacted?</legend>
          <label className="radio-row">
            <input
              type="radio"
              name="assessment-status"
              checked={status === 'impacted'}
              onChange={() => setStatus('impacted')}
            />
            Impacted
          </label>
          <label className="radio-row">
            <input
              type="radio"
              name="assessment-status"
              checked={status === 'not-impacted'}
              onChange={() => setStatus('not-impacted')}
            />
            Not impacted
          </label>
        </fieldset>

        <label className="field-group">
          <span>
            Rationale {status === 'not-impacted' && <span className="required">required</span>}
          </span>
          <textarea
            rows={4}
            value={rationale}
            onChange={(event) => setRationale(event.target.value)}
            placeholder="What did you check, and why is this the right conclusion?"
          />
        </label>

        <label className="field-group">
          <span>Owner</span>
          <input
            value={owner}
            onChange={(event) => setOwner(event.target.value)}
            placeholder="Name or role"
          />
        </label>

        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}

        <div className="drawer-actions">
          <button type="button" className="button-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={saving || !canSave}>
            {saving ? 'Saving...' : 'Save assessment'}
          </button>
        </div>
      </div>
    </div>
  );
}
