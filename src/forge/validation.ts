import { CATEGORY_ORDER } from '../engine/categories';
import type { AssessmentStatus, Category } from '../engine/types';

/**
 * Input validation shared by resolvers and Rovo actions. Pure on purpose: it
 * has no Forge imports, so every rule here is unit-tested.
 */

const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/;
const PROJECT_KEY = /^[A-Z][A-Z0-9_]{0,19}$/;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function isIssueKey(value: unknown): value is string {
  return typeof value === 'string' && ISSUE_KEY.test(value);
}

export function requireIssueKey(value: unknown, message: string): string {
  if (!isIssueKey(value)) {
    throw new ValidationError(message);
  }
  return value;
}

/** An absent or empty project key means "every project". Anything else must be a real key. */
export function parseOptionalProjectKey(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const key = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!PROJECT_KEY.test(key)) {
    throw new ValidationError('Project key must look like CHG.');
  }
  return key;
}

export function parseCategory(value: unknown): Category {
  if (typeof value !== 'string' || !CATEGORY_ORDER.includes(value as Category)) {
    throw new ValidationError('Unknown impact category.');
  }
  return value as Category;
}

export function parseCategories(values: unknown): Category[] {
  const list = Array.isArray(values) ? values : [];
  const categories = [...new Set(list.map((value) => parseCategory(value)))];
  if (categories.length === 0) {
    throw new ValidationError('Select at least one category.');
  }
  return categories;
}

export function parseStatus(value: unknown): Exclude<AssessmentStatus, 'not-assessed'> {
  if (value !== 'impacted' && value !== 'not-impacted') {
    throw new ValidationError('Assessment status must be impacted or not-impacted.');
  }
  return value;
}

export function parseRationale(
  status: Exclude<AssessmentStatus, 'not-assessed'>,
  value: unknown,
): string {
  const rationale = typeof value === 'string' ? value.trim() : '';
  if (status === 'not-impacted' && rationale.length === 0) {
    throw new ValidationError('A rationale is required when a category is not impacted.');
  }
  if (rationale.length > 2000) {
    throw new ValidationError('Keep the rationale under 2000 characters.');
  }
  return rationale;
}

export function parseOptionalText(value: unknown, maxLength = 200): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed.slice(0, maxLength);
}
