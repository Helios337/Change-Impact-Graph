# Change Impact Graph

A Jira issue panel for pharma and medical-device change control. A change request is traversed through its Jira links, grouped into impact categories, and checked against a transparent required-category matrix. The panel shows covered areas, blind spots, linked-but-unassessed records, similar prior changes with their deviation/CAPA outcomes, and public FDA signals kept separate from the Jira risk score.

For a beginner-friendly explanation of Atlassian, Jira, Forge, the graph model, risk formula, readiness gates, practice exercises, and quizzes, read [the learning guide](docs/LEARNING_GUIDE.md).

**Decision support only.** A qualified human reviews and approves every assessment. This is not 21 CFR Part 11 compliant or GxP validated. The Jira demo records are synthetic; public evidence is a checked-in openFDA snapshot.

## What works

- Pure TypeScript graph engine: breadth-first traversal, cycles, depth and node caps, unknown kinds, inaccessible links.
- Category matrix, coverage, blind spots, silent links, similar-change matching, and an explainable risk score.
- Live Jira traversal through `requestJira` as the signed-in user, batched JQL, pagination, depth 3 and 150-issue cap.
- Demo mode on any issue, with the bundled CHG-101 fixture and a live/demo toggle.
- Assessment drawer: Impacted / Not impacted, rationale, owner. Saved per change in Forge KVS.
- Coverage, risk, map and blind spots update immediately after a save.
- History. Prior closed changes are matched by shared supplier, equipment, or SOP neighbours. The panel surfaces their deviation and CAPA outcomes with the shared records as evidence.
- Public evidence panel backed by a checked-in openFDA snapshot: recall and shortage signals matched by explicit product, ingredient, company or manufacturer phrases. Each result shows the record ID, official URL, exact Jira key and summary that matched, match confidence, provenance, suggested review areas and disclaimer. Malformed snapshot records produce visible warnings. Evidence never changes the risk score.
- Deterministic, cited assessment draft, copyable from the panel, including public evidence citations, matched Jira context, suggested review areas and disclaimers.
- Follow-up task creation for unassessed required categories, deduplicated by label.
- Rovo agent **Change Impact Analyst** with three GET actions: `get-change-impact`, `get-similar-changes`, `get-assessment-draft`.
- 49 Vitest tests for the engine, Jira mapping, assessment updates, live traversal, public evidence and draft.

## Prerequisites

- Node.js **24.22.1+** (Forge CLI does not support Node 26.11.1).
- Forge CLI: `npm install -g @forge/cli@latest`.
- An Atlassian account. `forge site provision` creates a demo site with enterprise Jira and Rovo.
- Optional: Rovo-enabled site to try the agent. The panel works without Rovo.

## Run locally

```bash
source ~/.nvm/nvm.sh
nvm use
npm install
npm --prefix static/ui install

npm run status
npm test
npm run typecheck
```

Local visual preview, no Forge login needed:

```bash
npm run preview
# open http://127.0.0.1:5173/?preview=1
```

In preview mode, assessments update locally so you can test the drawer and coverage changes. The preview never calls Forge.

## Deploy

```bash
source ~/.nvm/nvm.sh
nvm use

npm --prefix static/ui run build
forge lint
forge deploy -e development
forge install --demo-site -p Jira -e development
```

Open any Jira issue and find the **Change Impact** panel. If it is not visible, check the **Apps** menu on the issue.

For a specific site:

```bash
forge install --site your-site.atlassian.net -p Jira -e development
```

## Install link for judges

1. Deploy to production: `forge deploy -e production`.
2. Open the Developer Console: `forge console`.
3. Distribution -> Edit -> Sharing.
4. Select Jira, save, and copy the installation link.
5. Test the link in a logged-out browser and on a clean site.

Put the link in `docs/JUDGES.md` and `docs/DEVPOST.md`.

## Architecture

```text
Jira issue
  └─ jira:issuePanel (Custom UI React, static/ui/build)
       └─ invoke("getImpact" | "saveAssessment" | "createFollowUpTasks")
            └─ src/index.ts (Forge resolver)
                 ├─ src/forge/analysis.ts  demo/live selection, fallback
                 ├─ src/forge/jira.ts      batched JQL traversal asUser
                 ├─ src/forge/evidence.ts  checked-in openFDA snapshot loader
                 ├─ src/forge/store.ts     KVS, one document per change
                 ├─ src/forge/tasks.ts     follow-up issues with dedupe
                 └─ src/engine/
                      ├─ graph.ts    BFS, caps, grouping
                      ├─ rules.ts    required categories, coverage, risk
                      ├─ similar.ts  prior-change matching
                      ├─ evidence.ts explicit phrase matching, confidence
                      ├─ assess.ts   instant re-evaluation after save
                      └─ draft.ts    deterministic cited draft

Rovo chat
  └─ rovo:agent "Change Impact Analyst"
       └─ action GET x3 -> src/index.ts -> the same engine
```

`src/engine` has no Forge imports. It is the part tested locally and the part that powers both the panel and the Rovo actions.

## Data and storage

- Live mode reads Jira issues and links. It does not copy them into a separate database.
- Assessments are stored in Forge KVS:
  - Live: `assessment:<changeKey>`
  - Demo: `demo-assessment:<issueKey>`
- One document per change. The value is `{ assessments, updatedAt, updatedBy }`.
- No external server, database, or egress.
- Public evidence is a curated openFDA snapshot checked into the app at `src/fixtures/openfdaSnapshot.json`, retrieved 2026-12-21. Each record carries its source endpoint, query and retrieval date. It is not live data and is never written into the risk formula. Malformed records are rejected with visible warnings instead of silently changing the result. The exact source queries and selection rules are in `src/fixtures/OPENFDA.md`.
- Live mode fetches the issue description in the same Jira search request so evidence matching can use it. No new OAuth scopes are added.

## Demo story

The fixture is a supplier change for microcrystalline cellulose in a generic Metformin ER product:

- Required categories: 10 (always: risk, documentation, training; supplier-specific: validation, equipment, supplier, stability, regulatory, labeling, batch record).
- Covered on load: 7.
- Blind spots: stability (`STB-3` linked), regulatory (`REG-2` linked), labeling (no linked record).
- Prior change: `CHG-077` shares 5 records and led to `CAPA-14` (particle size OOS).
- Open deviation: `DEV-22` (late CoA from Supplier A).
- Risk on load: `High`, score `51`, from 2 silent links, 3 uncovered categories, 1 open deviation and 1 history flag.
- Public evidence on load: three checked-in openFDA signals. `D-0350-2023` matches microcrystalline cellulose and the linked supplier records, `D-1331-2020` matches the metformin ER product, and `SHORTAGE-0378-6002-91` matches the metformin ER product. Each shows the exact Jira key and summary that matched. Suggested review areas are display-only. They do not change the score.

The prompt's example said coverage should start around 40-50%. That conflicts with the explicit fixture test that expects exactly stability, regulatory and labeling as the only blind spots. This fixture uses 7/10 so the planted story is exact. To start lower, remove the `validation` and `batch-record` assessments and accept that those linked records also become silent links.

## Scopes

| Scope | Why |
|---|---|
| `read:jira-work` | Read the change issue, labels and linked records. |
| `write:jira-work` | Create follow-up tasks and issue links. |
| `storage:app` | Persist assessments in Forge KVS. |

No Confluence or Teamwork Graph scopes. Adding scopes later forces `forge install --upgrade` and re-consent.

## Rovo agent

Manifest modules:

- `rovo:agent` key `change-impact-analyst`.
- Three `action` modules with `actionVerb: GET`.
- Three function modules pointing to `index.getChangeImpact`, `index.getSimilarChanges`, `index.getAssessmentDraft`.

The action handlers use the same engine. If the requested issue is missing or not a change, they fall back to the CHG-101 fixture so the agent demo still works. The panel does not fall back on a missing issue; it shows an error.

Rovo is optional. The panel does not depend on it.

## Layout

```text
manifest.yml
src/
  engine/       pure TypeScript, unit-tested
  forge/        Forge-only adapters
  fixtures/     demoGraph.json, openfdaSnapshot.json, OPENFDA.md
  index.ts      resolver and action entry point
static/ui/      Vite + React Custom UI
tests/          Vitest
seed/           optional live-data seed script
docs/           judge instructions, Devpost text, video script
```

## Limitations

- The panel is a Jira issue panel, not a full eQMS, document-control system, or e-signature product.
- Live traversal is depth 3 and capped at 150 issues. It uses batched JQL, not N+1 calls.
- Confluence enrichment and Teamwork Graph are not implemented.
- Public evidence is a checked-in openFDA snapshot retrieved 2026-12-21, not a live feed. It can be stale or incomplete. It is a review prompt, not a causal or regulatory conclusion.
- No dark theme.
- The app is not 21 CFR Part 11 compliant or GxP validated. Customers validate their own use.
- No patient or production data. The Jira demo uses fictional suppliers and a generic drug name. Public evidence records are real public FDA records and include company names.
- `npm audit` reports transitive advisories in `@forge/bridge`'s ProseMirror dependency. The app does not parse pasted HTML. The suggested fix downgrades the bridge to an old breaking version, so it is intentionally not applied.

## Licenses

- React and Vite: MIT.
- `@forge/api`, `@forge/kvs`, `@forge/resolver`, `@forge/bridge`: Atlassian Forge packages.
- Vitest: MIT.
- No external graph library, fonts, or CDNs. The SVG map is hand-rolled.
