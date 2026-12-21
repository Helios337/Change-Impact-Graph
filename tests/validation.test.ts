import { describe, expect, it } from 'vitest';
import {
  isIssueKey,
  parseCategories,
  parseCategory,
  parseOptionalText,
  parseRationale,
  parseStatus,
  requireIssueKey,
  ValidationError,
} from '../src/forge/validation';

describe('resolver input validation (REQ-017)', () => {
  it('accepts Jira issue keys only', () => {
    expect(isIssueKey('CHG-101')).toBe(true);
    expect(isIssueKey('A1_B-7')).toBe(true);
    expect(isIssueKey('chg-101')).toBe(false);
    expect(isIssueKey('CHG-101 OR 1=1')).toBe(false);
    expect(isIssueKey(42)).toBe(false);
    expect(() => requireIssueKey('bad', 'Need a key')).toThrow(ValidationError);
  });

  it('parses categories and de-duplicates lists', () => {
    expect(parseCategory('stability')).toBe('stability');
    expect(() => parseCategory('pricing')).toThrow('Unknown impact category.');
    expect(parseCategories(['labeling', 'labeling', 'regulatory'])).toEqual([
      'labeling',
      'regulatory',
    ]);
    expect(() => parseCategories([])).toThrow('Select at least one category.');
    expect(() => parseCategories('stability')).toThrow('Select at least one category.');
  });

  it('requires a rationale for "not impacted"', () => {
    expect(parseStatus('impacted')).toBe('impacted');
    expect(() => parseStatus('not-assessed')).toThrow();
    expect(parseRationale('impacted', '  ')).toBe('');
    expect(() => parseRationale('not-impacted', '   ')).toThrow(/rationale is required/);
    expect(parseRationale('not-impacted', ' No change to label. ')).toBe('No change to label.');
    expect(() => parseRationale('impacted', 'x'.repeat(2001))).toThrow(/2000/);
  });

  it('normalises optional text', () => {
    expect(parseOptionalText('  QA  ')).toBe('QA');
    expect(parseOptionalText('   ')).toBeUndefined();
    expect(parseOptionalText(7)).toBeUndefined();
    expect(parseOptionalText('abcdef', 3)).toBe('abc');
  });
});

describe('project key filter (REQ-015, REQ-017)', () => {
  it('treats empty as every project and rejects JQL injection', async () => {
    const { parseOptionalProjectKey } = await import('../src/forge/validation');
    expect(parseOptionalProjectKey(undefined)).toBeUndefined();
    expect(parseOptionalProjectKey('')).toBeUndefined();
    expect(parseOptionalProjectKey(' chg ')).toBe('CHG');
    expect(() => parseOptionalProjectKey('CHG" OR project = "X')).toThrow(/Project key/);
  });
});
