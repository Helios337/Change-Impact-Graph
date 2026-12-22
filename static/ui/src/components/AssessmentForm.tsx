import { useEffect, useId, useRef, useState } from 'react';
import type { AssessmentStatus, CategoryAnalysis } from '@engine/types';
import { errorMessage } from '../lib/host';
import { Button } from './Button';

type Verdict = Exclude<AssessmentStatus, 'not-assessed'>;

export type SaveAssessment = (
  category: CategoryAnalysis,
  status: Verdict,
  rationale: string,
  owner: string,
) => Promise<void>;

/**
 * Opens under the row it belongs to. The panel iframe grows with its content, so
 * a centred modal could open outside the visible part of the Jira page.
 */
export function AssessmentForm({
  category,
  onSave,
  onClose,
}: {
  category: CategoryAnalysis;
  onSave: SaveAssessment;
  onClose: () => void;
}) {
  const existing = category.assessment;
  const [status, setStatus] = useState<Verdict>(
    existing?.status === 'not-impacted' ? 'not-impacted' : 'impacted',
  );
  const [rationale, setRationale] = useState(existing?.rationale ?? '');
  const [owner, setOwner] = useState(existing?.owner ?? '');
  const [saving, setSaving] = useState(false);
  const [missingRationale, setMissingRationale] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const firstField = useRef<HTMLInputElement>(null);
  const rationaleField = useRef<HTMLTextAreaElement>(null);

  useEffect(() => firstField.current?.focus(), []);

  const rationaleRequired = status === 'not-impacted';

  async function submit() {
    if (rationaleRequired && rationale.trim() === '') {
      setMissingRationale(true);
      rationaleField.current?.focus();
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(category, status, rationale.trim(), owner.trim());
      onClose();
    } catch (saveError) {
      setError(errorMessage(saveError, 'Could not save the assessment. Try again.'));
      setSaving(false);
    }
  }

  return (
    <form
      className="form"
      aria-label={`Assess ${category.label}`}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !saving) {
          onClose();
        }
      }}
    >
      <fieldset className="field">
        <legend>Does this change affect {category.label.toLowerCase()}?</legend>
        <div className="radios">
          <label className="radio">
            <input
              ref={firstField}
              type="radio"
              name={`${id}-status`}
              checked={status === 'impacted'}
              onChange={() => {
                setStatus('impacted');
                setMissingRationale(false);
              }}
            />
            Impacted
          </label>
          <label className="radio">
            <input
              type="radio"
              name={`${id}-status`}
              checked={status === 'not-impacted'}
              onChange={() => setStatus('not-impacted')}
            />
            Not impacted
          </label>
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor={`${id}-rationale`}>
          Rationale{' '}
          {rationaleRequired && (
            <span className="required" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <textarea
          ref={rationaleField}
          id={`${id}-rationale`}
          rows={3}
          value={rationale}
          aria-required={rationaleRequired}
          aria-invalid={missingRationale}
          aria-describedby={`${id}-rationale-help`}
          onChange={(event) => {
            setRationale(event.target.value);
            setMissingRationale(false);
          }}
        />
        <p
          id={`${id}-rationale-help`}
          className={missingRationale ? 'field-error' : 'field-help'}
          role={missingRationale ? 'alert' : undefined}
        >
          {missingRationale
            ? 'Add a rationale to record this area as not impacted.'
            : 'What you checked, and why this is the right conclusion.'}
        </p>
      </div>

      <div className="field field-short">
        <label htmlFor={`${id}-owner`}>Owner</label>
        <input
          id={`${id}-owner`}
          type="text"
          value={owner}
          aria-describedby={`${id}-owner-help`}
          onChange={(event) => setOwner(event.target.value)}
        />
        <p id={`${id}-owner-help`} className="field-help">
          Name or role
        </p>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      <div className="button-group">
        <Button type="submit" appearance="primary" disabled={saving}>
          {saving ? 'Saving' : 'Save assessment'}
        </Button>
        <Button appearance="subtle" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
