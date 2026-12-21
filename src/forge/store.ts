import { kvs } from '@forge/kvs';
import type { Assessment } from '../engine/types';

export type StoredAssessments = {
  assessments: Assessment[];
  updatedAt: string;
  updatedBy: string;
};

export function assessmentKey(issueKey: string, demoMode: boolean): string {
  return demoMode ? `demo-assessment:${issueKey}` : `assessment:${issueKey}`;
}

export async function loadAssessments(
  issueKey: string,
  demoMode: boolean,
): Promise<Assessment[]> {
  const stored = (await kvs.get(assessmentKey(issueKey, demoMode))) as
    | StoredAssessments
    | undefined;
  return stored?.assessments ?? [];
}

export async function persistAssessment(
  issueKey: string,
  demoMode: boolean,
  assessment: Assessment,
): Promise<void> {
  const key = assessmentKey(issueKey, demoMode);
  const stored = (await kvs.get(key)) as StoredAssessments | undefined;
  const assessments = [
    ...(stored?.assessments ?? []).filter(
      (existing) => existing.category !== assessment.category,
    ),
    assessment,
  ];
  await kvs.set(key, {
    assessments,
    updatedAt: assessment.updatedAt,
    updatedBy: assessment.updatedBy,
  } satisfies StoredAssessments);
}
