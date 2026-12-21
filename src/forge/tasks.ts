import api, { route } from '@forge/api';
import { CATEGORY_META } from '../engine/categories';
import type { Category } from '../engine/types';

export type FollowUpResult = {
  created: string[];
  skipped: string[];
};

export async function createFollowUpTasks(
  issueKey: string,
  categories: Category[],
): Promise<FollowUpResult> {
  const rootResponse = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}?fields=project,issuetype,summary`);
  if (!rootResponse.ok) {
    throw new Error(`Could not read ${issueKey} to create follow-up tasks.`);
  }
  const root = (await rootResponse.json()) as {
    fields?: { project?: { key?: string }; issuetype?: { name?: string } };
  };
  const projectKey = root.fields?.project?.key;
  const fallbackType = root.fields?.issuetype?.name;
  if (!projectKey) {
    throw new Error(`Could not find the project for ${issueKey}.`);
  }

  const created: string[] = [];
  const skipped: string[] = [];

  for (const category of categories) {
    const label = `cig-followup-${issueKey}-${category}`;
    const existing = await findExisting(projectKey, label);
    if (existing) {
      skipped.push(existing);
      continue;
    }

    const body = {
      fields: {
        project: { key: projectKey },
        summary: `Assess ${CATEGORY_META[category].label} impact for ${issueKey}`,
        description: {
          type: 'doc',
          version: 1,
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: `Follow-up from ${issueKey}. Record whether ${CATEGORY_META[category].label} is impacted, with a rationale and owner.`,
                },
              ],
            },
          ],
        },
        labels: ['cig-followup', label],
      },
    };

    const createdKey = await createIssue(body, fallbackType);
    created.push(createdKey);
    await linkToChange(createdKey, issueKey);
  }

  return { created, skipped };
}

async function findExisting(projectKey: string, label: string): Promise<string | null> {
  const jql = `project = "${projectKey}" AND labels = "${label}"`;
  const response = await api
    .asUser()
    .requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=key&maxResults=1`);
  if (!response.ok) {
    throw new Error(`Could not check for an existing follow-up task (${response.status}).`);
  }
  const data = (await response.json()) as { issues?: Array<{ key?: string }> };
  return data.issues?.[0]?.key ?? null;
}

async function createIssue(
  body: {
    fields: {
      project: { key: string };
      summary: string;
      description: unknown;
      labels: string[];
    };
  },
  fallbackType: string | undefined,
): Promise<string> {
  const attempts = ['Task', fallbackType].filter(
    (value, index, all): value is string =>
      Boolean(value) && all.indexOf(value) === index,
  );

  let lastError = '';
  for (const issueType of attempts) {
    const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: { ...body.fields, issuetype: { name: issueType } },
      }),
    });
    if (response.ok) {
      const issue = (await response.json()) as { key?: string };
      if (issue.key) {
        return issue.key;
      }
      throw new Error('Jira created the issue without returning a key.');
    }
    lastError = `${response.status}: ${await response.text()}`;
  }

  throw new Error(`Could not create the follow-up task (${lastError}).`);
}

async function linkToChange(createdKey: string, issueKey: string): Promise<void> {
  const response = await api.asUser().requestJira(route`/rest/api/3/issueLink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: { name: 'Relates' },
      inwardIssue: { key: createdKey },
      outwardIssue: { key: issueKey },
    }),
  });
  if (!response.ok) {
    throw new Error(`Created ${createdKey} but could not link it to ${issueKey}.`);
  }
}
