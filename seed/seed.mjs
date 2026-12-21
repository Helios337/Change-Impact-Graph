#!/usr/bin/env node
/**
 * Optional live-data seed for the Change Impact Graph demo.
 *
 * Usage:
 *   JIRA_BASE_URL=https://your-site.atlassian.net \
 *   JIRA_EMAIL=you@example.com \
 *   JIRA_API_TOKEN=... \
 *   JIRA_PROJECT_KEY=CHG \
 *   node seed/seed.mjs
 *
 * The script creates labelled issues in one existing Jira project and links
 * them to a change request. It does not create a project or change schemes.
 * Safe to re-run only after removing the demo-seed issues.
 */

const base = (process.env.JIRA_BASE_URL ?? '').replace(/\/$/, '');
const email = process.env.JIRA_EMAIL;
const token = process.env.JIRA_API_TOKEN;
const projectKey = process.env.JIRA_PROJECT_KEY;
const issueType = process.env.JIRA_ISSUE_TYPE || 'Task';

if (!base || !email || !token || !projectKey) {
  console.error(
    'Set JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN and JIRA_PROJECT_KEY before running this script.',
  );
  process.exit(1);
}

const auth = `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;

async function jira(path, options = {}) {
  const response = await fetch(`${base}/rest/api/3${path}`, {
    ...options,
    headers: {
      Authorization: auth,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${await response.text()}`);
  }
  return response.status === 204 ? null : response.json();
}

async function search(jql) {
  const data = await jira(
    `/search/jql?jql=${encodeURIComponent(jql)}&fields=key&maxResults=10`,
  );
  return data.issues ?? [];
}

async function createIssue(summary, labels) {
  return jira('/issue', {
    method: 'POST',
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        issuetype: { name: issueType },
        summary,
        labels: [...labels, 'demo-seed'],
      },
    }),
  });
}

async function link(inwardKey, outwardKey) {
  await jira('/issueLink', {
    method: 'POST',
    body: JSON.stringify({
      type: { name: 'Relates' },
      inwardIssue: { key: inwardKey },
      outwardIssue: { key: outwardKey },
    }),
  });
}

const existing = await search(`project = "${projectKey}" AND labels = "demo-seed"`);
if (existing.length > 0) {
  console.error(
    `Found ${existing.length} existing demo-seed issue(s), for example ${existing[0].key}. Remove them first or seed a different project.`,
  );
  process.exit(1);
}

const root = await createIssue(
  'Qualify alternate supplier (Supplier B) for microcrystalline cellulose used in Metformin ER 500 mg tablets',
  ['kind-change', 'ctype-supplier'],
);

const records = [
  ['Supplier A - current microcrystalline cellulose source', ['kind-supplier']],
  ['Supplier B - proposed alternate microcrystalline cellulose source', ['kind-supplier']],
  ['Quality Agreement - Supplier A', ['kind-quality-agreement']],
  ['SOP-12 Incoming Raw Material Sampling', ['kind-sop']],
  ['SOP-18 Supplier Qualification', ['kind-sop']],
  ['SOP-31 Blend Uniformity Testing', ['kind-sop']],
  ['Blender B-200', ['kind-equipment']],
  ['Dissolution Apparatus', ['kind-equipment']],
  ['Process Validation PV-MET-ER', ['kind-validation']],
  ['Ongoing Stability Study MET-ER 500 mg', ['kind-stability']],
  ['ANDA annual report / variation filing assessment', ['kind-regulatory']],
  ['Package insert - inactive ingredients section', ['kind-labeling']],
  ['QC incoming inspection team training record', ['kind-training']],
  ['Granulation operators training record', ['kind-training']],
  ['Master Batch Record MBR-MET-ER', ['kind-batch-record']],
  ['Excipient supplier risk assessment', ['kind-risk-assessment']],
  ['Excipient supplier change - alternate lactose source', ['kind-change', 'ctype-supplier']],
  ['Particle size OOS after supplier change', ['kind-capa']],
  ['Late CoA from Supplier A', ['kind-deviation']],
];

const created = [];
for (const [summary, labels] of records) {
  const issue = await createIssue(summary, labels);
  created.push(issue.key);
  await link(issue.key, root.key);
}

console.log(`Created change request ${root.key}`);
console.log(`Created and linked ${created.length} records:`);
console.log(created.join(', '));
console.log('');
console.log('Open the change request in Jira and switch the panel from Demo data to Live data.');
console.log('Record assessments on the blind spots to see coverage and risk change.');
