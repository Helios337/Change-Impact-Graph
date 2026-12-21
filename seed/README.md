# Seed live demo data

This is optional. The app works in demo mode on any Jira site with no setup.

Use this only when you want the panel to read real Jira issues instead of the bundled CHG-101 fixture.

## What it creates

- One change request labelled `kind-change` and `ctype-supplier`.
- 19 linked records labelled `kind-sop`, `kind-supplier`, `kind-validation`, `kind-stability`, `kind-regulatory`, `kind-labeling`, `kind-training`, `kind-batch-record`, `kind-risk-assessment`, `kind-capa`, `kind-deviation`.
- Every issue also gets the `demo-seed` label.
- All records are linked to the change request with the Jira `Relates` link type.

The script does not create a project, issue type, or link type. It uses an existing project and the `Task` issue type by default.

## Run

```bash
JIRA_BASE_URL=https://your-site.atlassian.net \
JIRA_EMAIL=you@example.com \
JIRA_API_TOKEN=your-api-token \
JIRA_PROJECT_KEY=CHG \
node seed/seed.mjs
```

Use `JIRA_ISSUE_TYPE=Change` if your project does not have `Task`.

## Clean up

The script refuses to run if it finds existing `demo-seed` issues. Remove them in Jira, or use a separate project for each run.

## Then

1. Open the created change request.
2. In the panel, click **Use live data**.
3. The graph is now read from Jira with `read:jira-work` as the signed-in user.
4. Record assessments on the blind spots and watch coverage and risk change.

If the change request is not labelled `kind-change`, the panel stays in demo mode and says so.
