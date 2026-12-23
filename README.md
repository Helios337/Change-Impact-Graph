# Change Impact Graph

Change control for pharma and medical-device teams, inside Jira.
For one change request, it shows what the change could touch, which required impact areas nobody has assessed, and whether the change is ready for approval review.
For the whole portfolio, it shows which open changes are blocked, which gaps repeat across changes, and which records several changes are touching at the same time.

The app walks a change request's Jira links, groups the linked records into impact categories and checks them against a transparent required-category matrix.
It shows covered areas, blind spots, linked-but-unassessed records, similar prior changes with their deviation and CAPA outcomes, and public FDA signals kept separate from the Jira risk score.

For a beginner-friendly explanation of Atlassian, Jira, Forge, the graph model, the risk formula and readiness gates, read [the learning guide](docs/LEARNING_GUIDE.md).
The product contract is [docs/SPEC.md](docs/SPEC.md), and [docs/TRACE.md](docs/TRACE.md) maps every requirement to code and tests.

**Decision support only.** A qualified human must review and approve every assessment.
This is not 21 CFR Part 11 compliant or GxP validated.
The Jira demo records are synthetic; public evidence is a checked-in openFDA snapshot.

## What works

### Issue panel (`jira:issuePanel`)

- **Approval readiness gates.** Five gates, two blockers (coverage, silent links) and three warnings (open deviations, history, visibility). Each failing gate names the exact categories or Jira keys. The verdict is "Not ready for approval", "Needs attention" or "Ready for approval review".
- **Impact map**: a tree of the change, its impact areas and their linked records. Unassessed areas come first with the reason they are required. Select a record to see its status and open it in Jira.
- **Coverage, blind spots and silent links** from a transparent category matrix, plus an explainable risk score.
- **Assess in place**: the form opens under its row on the map. Impacted or Not impacted, rationale and owner, saved per change in Forge KVS. Coverage, risk, readiness and the map update immediately.
- **History**: prior closed changes matched by shared supplier, equipment or SOP neighbours, with their deviation and CAPA outcomes.
- **Public evidence** from a checked-in openFDA snapshot, matched by explicit product, ingredient, company or manufacturer phrases. Every match cites the Jira key and phrase that matched, its provenance and a disclaimer. Evidence never changes the risk score or readiness.
- **Deterministic cited draft**, copyable, including the readiness gates.
- **Follow-up tasks** for unassessed required categories, deduplicated by label.
- Tabs for Impact map, Records, History and Evidence, with full keyboard support.

### Portfolio page (`jira:globalPage`)

- One summary line: open changes, average coverage and records shared between changes.
- **Approval queue**: every open change, blocked first, then by risk, with readiness, risk, coverage and what to look into. Filter it by readiness.
- **Coverage heatmap**: one row per change and one column per impact category. Each cell shows covered, silent link, gap or not required, with an icon and a label so state never depends on colour alone.
- **Collisions**: records (SOPs, equipment, validation, stability studies, regulatory filings and so on) that two or more open changes link to directly.
- **Systemic gaps**: impact categories left uncovered across changes, most widespread first.
- Live mode reads up to 20 open changes with one JQL query and analyses four at a time. With no open changes it shows a labelled demo portfolio.

### Rovo agent

**Change Impact Analyst** with four GET actions:

| Action | Input | What it answers |
|---|---|---|
| `get-change-impact` | `issueKey` | Coverage, risk, readiness, blind spots, history and evidence for one change |
| `get-similar-changes` | `issueKey` | Prior changes and their outcomes |
| `get-assessment-draft` | `issueKey` | A cited draft with the readiness gates |
| `get-portfolio-overview` | optional `projectKey` | Blocked changes, collisions and systemic gaps |

Every payload stays under 8 KB.

### Quality

- Atlassian design tokens throughout, so the panel and page follow the Jira light or dark theme.
- The layout works from a narrow Jira sidebar to a wide global page.
- Every resolver and action input is validated.
- 75 Vitest tests across 12 files, a typechecked UI and a GitHub Actions workflow that runs `npm run check`.

## Prerequisites

- Node.js **24.22.1+** (Forge CLI does not support Node 26.11.1).
- Forge CLI: `npm install -g @forge/cli@latest`.
- An Atlassian account. `forge site provision` creates a demo site with enterprise Jira and Rovo.
- Optional: a Rovo-enabled site to try the agent. The panel and the portfolio page work without Rovo.

## Run locally

```bash
source ~/.nvm/nvm.sh
nvm use
npm install
npm --prefix static/ui install

npm run status
npm run check
```

`npm run check` runs the backend typecheck, the tests and the UI build (which typechecks the UI).
It is the gate for every change and the command CI runs.

Local visual preview, no Forge login needed:

```bash
npm run preview
```

Then open one of these:

| View | URL |
|---|---|
| Issue panel | `http://127.0.0.1:5173/?preview=1` |
| Portfolio page | `http://127.0.0.1:5173/?preview=1&view=portfolio` |
| Either view in dark mode | add `&theme=dark` |

In preview mode, assessments update locally so you can try the form, coverage and readiness changes.
The preview never calls Forge.

### Demo site

The same preview can be hosted as a static site, so people can try the app without Jira.
`demo/index.html` is a small shell around the app bundle.

```bash
npm run build:demo
```

This writes the site to `dist/demo`.
The **Demo site** workflow (`.github/workflows/demo.yml`) publishes it to GitHub Pages on every push to `main`.
It uses synthetic records only and has no live Jira data, follow-up tasks or Rovo agent.

## Deploy

```bash
source ~/.nvm/nvm.sh
nvm use

npm run check
forge lint
forge deploy -e development
forge install --demo-site -p Jira -e development
```

Open any Jira issue and find the **Change Impact** panel.
If it is not visible, check the **Apps** menu on the issue.
The portfolio is under **Apps > Change Impact Portfolio** in the Jira sidebar.

Existing installs pick up a new deploy automatically as long as the scopes stay the same.
Only a scope change creates a major version, which needs `forge install --upgrade` and re-consent.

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

```mermaid
flowchart TD
    panel["Jira issue panel"] --> ui["Custom UI bundle"]
    page["Portfolio page"] --> ui
    ui --> resolvers["Resolvers<br/>validate and delegate"]
    agent["Rovo agent<br/>Change Impact Analyst"] --> actions["Read-only actions"]
    resolvers --> forge["src/forge<br/>Jira search, storage, tasks"]
    resolvers --> engine["src/engine<br/>graph, rules, readiness, risk"]
    actions --> engine
    forge --> engine
```

```text
Jira issue                         Jira navigation
  └─ jira:issuePanel                 └─ jira:globalPage
       └─ one Custom UI bundle (static/ui), view picked from the Forge context
            └─ invoke(getImpact | saveAssessment | createFollowUpTasks | getPortfolio)
                 └─ src/resolvers/index.ts    validate input, delegate
                      ├─ src/forge/validation.ts  input rules
                      ├─ src/forge/analysis.ts    demo/live selection, fallback
                      ├─ src/forge/portfolio.ts   JQL list, capped concurrent analysis
                      ├─ src/forge/jira.ts        batched JQL traversal as the user
                      ├─ src/forge/evidence.ts    checked-in openFDA snapshot loader
                      ├─ src/forge/store.ts       KVS, one document per change
                      ├─ src/forge/tasks.ts       follow-up issues with dedupe
                      └─ src/engine/              pure TypeScript
                           ├─ graph.ts      BFS, caps, grouping
                           ├─ rules.ts      required categories, coverage, risk
                           ├─ readiness.ts  approval readiness gates
                           ├─ portfolio.ts  ranking, heatmap, collisions, systemic gaps
                           ├─ similar.ts    prior-change matching
                           ├─ evidence.ts   explicit phrase matching, confidence
                           ├─ assess.ts     instant re-evaluation after save
                           ├─ compact.ts    small Rovo payloads
                           └─ draft.ts      deterministic cited draft

Rovo chat
  └─ rovo:agent "Change Impact Analyst"
       └─ action GET x4 -> src/actions/rovo.ts -> the same engine
```

`src/engine` has no Forge imports.
It is the part tested locally and the part that powers the panel, the portfolio page and the Rovo actions.
In the UI, `static/ui/src/lib/host.ts` is the only module that imports `@forge/bridge`.

## Data and storage

- Live mode reads Jira issues and links. It does not copy them into a separate database.
- Assessments are stored in Forge KVS:
  - Live: `assessment:<changeKey>`
  - Demo: `demo-assessment:<issueKey>`
- One document per change. The value is `{ assessments, updatedAt, updatedBy }`.
- No external server, database or egress.
- Public evidence is a curated openFDA snapshot checked into the app at `src/fixtures/openfdaSnapshot.json`, retrieved 2026-12-21.
  Each record carries its source endpoint, query and retrieval date.
  It is not live data and is never written into the risk formula.
  Malformed records are rejected with visible warnings.
  The exact source queries and selection rules are in `src/fixtures/OPENFDA.md`.
- Live mode fetches the issue description in the same Jira search request so evidence matching can use it. No extra OAuth scopes are needed.

## Demo story

CHG-101 is a supplier change for microcrystalline cellulose in a generic Metformin ER product:

- Required categories: 10 (always: risk, documentation, training; supplier-specific: validation, equipment, supplier, stability, regulatory, labeling, batch record).
- Covered on load: 7.
- Blind spots: stability (`STB-3` linked), regulatory (`REG-2` linked), labeling (no linked record).
- Prior change: `CHG-077` shares 5 records and led to `CAPA-14` (particle size OOS).
- Open deviation: `DEV-22` (late CoA from Supplier A).
- Risk on load: `High`, score `51`, from 2 silent links, 3 uncovered categories, 1 open deviation and 1 history flag.
- Readiness on load: "Not ready for approval", 1 of 5 gates passed, with 2 blockers and 2 warnings.
- Public evidence on load: three checked-in openFDA signals, each showing the exact Jira key and summary that matched.

The demo portfolio adds five synthetic changes that share records with CHG-101:

| Change | Type | Readiness | Risk | Coverage |
|---|---|---|---|---|
| CHG-102 | Equipment | Not ready for approval | High 51 | 4/7 |
| CHG-101 | Supplier | Not ready for approval | High 51 | 7/10 |
| CHG-105 | Document | Not ready for approval | Medium 19 | 2/3 |
| CHG-103 | Process | Needs attention | Low 5 | 8/8 |
| CHG-104 | Method | Ready for approval review | Low 0 | 5/5 |
| CHG-106 | Equipment | Ready for approval review | Low 0 | 7/7 |

Seven records collide, led by batch record `BR-2`, which CHG-101, CHG-102 and CHG-103 all change.

## Scopes

| Scope | Why |
|---|---|
| `read:jira-work` | Read the change issue, labels and linked records. |
| `write:jira-work` | Create follow-up tasks and issue links. |
| `storage:app` | Persist assessments in Forge KVS. |

No Confluence or Teamwork Graph scopes.
Adding scopes later forces `forge install --upgrade` and re-consent.

## Rovo agent

Manifest modules:

- `rovo:agent` key `change-impact-analyst`.
- Four `action` modules with `actionVerb: GET`.
- Four function modules pointing to `index.getChangeImpact`, `index.getSimilarChanges`, `index.getAssessmentDraft` and `index.getPortfolioOverview`.

The single-change handlers fall back to the CHG-101 fixture when the requested issue is missing or not a change, so the agent demo still works.
The portfolio handler falls back to the demo portfolio when the site has no open changes.
The panel does not fall back on a missing issue; it shows an error.

Rovo is optional. The panel and the portfolio page do not depend on it.

## Layout

```text
manifest.yml
src/
  engine/       pure TypeScript, unit-tested
  forge/        Forge-only adapters and input validation
  resolvers/    Custom UI resolvers
  actions/      Rovo action handlers
  fixtures/     demoGraph.json, demoPortfolio.json, openfdaSnapshot.json, OPENFDA.md
  index.ts      Forge entry point (re-exports only)
static/ui/
  src/lib/        host.ts, the only @forge/bridge import
  src/views/      IssuePanel, PortfolioPage
  src/theme.css   fallback values for the Atlassian design tokens
  src/styles.css  layout and components, tokens only
  src/components/ map, assessment form, readiness, tabs, panels, shared Button, Lozenge and Icon
tests/          Vitest
seed/           optional live-data seed script
docs/           SPEC, TRACE, judge instructions, Devpost text, video script
.github/        CI workflow
```

## Limitations

- This is a Jira app, not a full eQMS, document-control system or e-signature product.
- Live traversal is depth 3 and capped at 150 issues per change. It uses batched JQL, not N+1 calls.
- The live portfolio analyses up to 20 open changes. Larger portfolios show the 20 most recently updated and say so.
- Confluence enrichment and Teamwork Graph are not implemented.
- Public evidence is a checked-in openFDA snapshot retrieved 2026-12-21, not a live feed. It can be stale or incomplete. It is a signal for review, not a causal or regulatory conclusion.
- The app is not 21 CFR Part 11 compliant or GxP validated. Customers validate their own use.
- No patient or production data. The Jira demo uses fictional suppliers and a generic drug name. Public evidence records are real public FDA records and include company names.
- `npm audit` reports transitive advisories in `@forge/bridge`'s ProseMirror dependency. The app does not parse pasted HTML. The suggested fix downgrades the bridge to an old breaking version, so it is intentionally not applied.

## Licenses

- This project: Apache License 2.0, see [LICENSE](LICENSE).
- React and Vite: MIT.
- `@forge/api`, `@forge/kvs`, `@forge/resolver`, `@forge/bridge`: Atlassian Forge packages.
- Vitest: MIT.
- No external graph library, fonts or CDNs. The SVG map is hand-rolled.
