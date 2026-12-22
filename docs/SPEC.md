# SPEC - Change Impact Graph

**Status:** contract for Codegeist 2026.
**Rule:** if code and this document disagree, stop and say which one is wrong before changing either.

## 1. Purpose

Change Impact Graph is a Forge app for pharmaceutical and medical-device change control in Jira.
It answers two questions a spreadsheet cannot.
For one change request: what could this change touch, which required impact areas has nobody assessed, and is it ready for approval review?
For the whole portfolio: which open changes are blocked, which impact areas are missing everywhere, and which records are being changed by more than one change at the same time?

**Product boundary:** decision support.
A qualified human reviews and approves every assessment.
The app never approves a change and never makes a regulatory decision.

## 2. Users and jobs

| User | Job to be done | Where they work |
|---|---|---|
| QA change-control owner | Know whether a change is ready for approval review and what blocks it | Issue panel |
| QA manager | See every open change, the blocked ones first, and cross-change collisions | Portfolio page |
| Validation, QC, Regulatory Affairs | Record an impact assessment with a rationale | Issue panel, form in the impact map |
| Any reviewer | Ask what is missing in plain language | Rovo agent |

## 3. Terminology

- **Change request**: a Jira issue labelled `kind-change`, typed by a `ctype-*` label.
- **Record**: a linked Jira issue labelled `kind-*` (SOP, equipment, supplier, validation and so on).
- **Required category**: an impact area the category matrix requires for the change type.
- **Blind spot**: a required category with no assessment, or "not impacted" without a rationale.
- **Silent link**: a blind spot that already has a linked record nobody assessed.
- **Readiness gate**: one check on the way to approval review. A gate is a blocker or a warning.
- **Collision**: a record that two or more open changes link to directly (depth 1).
- **Systemic gap**: a required category that is a blind spot in at least one open change, ranked by how many changes share it.

## 4. Domain rules

### 4.1 Graph and coverage

- Live traversal follows Jira issue links in both directions, depth 3, capped at 150 issues, batched with JQL.
- The category matrix (`src/engine/categories.ts`) is a configurable heuristic: risk, documentation and training are always required; the change type adds the rest.
- Coverage is covered required categories over required categories.
- "Impacted" covers a category. "Not impacted" covers it only with a non-empty rationale.

### 4.2 Risk

`score = min(100, 8 x silent links + 6 x uncovered required categories + 5 x open deviations on linked records + 12 x similar prior changes with a CAPA or deviation)`.
Bands: high at 50 or more, medium at 25 or more, otherwise low.
Any silent link, gap or history flag raises the floor to medium.
Public evidence never enters the score.

### 4.3 Approval readiness

| Gate | Severity | Passes when |
|---|---|---|
| `coverage` | blocker | No blind spots |
| `silent-links` | blocker | No silent links |
| `open-deviations` | warning | No open deviation among linked records |
| `history` | warning | No similar prior change ended in a CAPA or deviation |
| `visibility` | warning | No linked record was unreadable and the graph was not truncated |

- Status is `blocked` if any blocker fails, `attention` if only warnings fail, otherwise `ready`.
- Labels: "Not ready for approval", "Needs attention", "Ready for approval review".
- Every failing gate names the exact categories or issue keys.
- Readiness is recomputed with every saved assessment, with no refetch.

### 4.4 Portfolio

- The portfolio lists open change requests: `labels = "kind-change" AND statusCategory != Done ORDER BY updated DESC`, capped at 20, analysed four at a time.
- Rows sort by readiness (blocked, attention, ready), then risk score descending, then coverage ascending, then key.
- The heatmap shows one cell per change and category: covered, silent link, gap, or not required.
- Collisions consider only direct links to shared assets (SOP, equipment, supplier, quality agreement, validation, stability, regulatory, labeling, batch record). Training records, outcomes and other changes are not collisions.
- Systemic gaps list every category that is a blind spot in at least one change, most widespread first.
- The approval queue can be filtered by readiness, and each filter shows its count.
- The open gap count returned to Rovo is the total number of blind spots.
- If no open change exists, the page shows the labelled demo portfolio.
- A change that fails to load is reported in the notes and does not fail the page.

### 4.5 Public evidence

A checked-in openFDA snapshot is matched by explicit product, ingredient, company or manufacturer phrases.
Each match names the Jira key and phrase that matched, its provenance, and a disclaimer.
It is displayed separately and never changes coverage, risk or readiness.

## 5. Forge integration

| Module | Key | Purpose |
|---|---|---|
| `jira:issuePanel` | `change-impact-panel` | Impact map, readiness, gaps, history, evidence, assessments |
| `jira:globalPage` | `change-impact-portfolio` | Portfolio page |
| `function` | `resolver` | Custom UI resolvers |
| `function` + `action` | four GET actions | Rovo actions |
| `rovo:agent` | `change-impact-analyst` | Rovo agent |

Scopes: `read:jira-work`, `write:jira-work` (follow-up tasks only), `storage:app`.
No other scopes.

### 5.1 Resolvers

| Resolver | Input | Returns |
|---|---|---|
| `getImpact` | `{ issueKey, demoMode }` | `Analysis` |
| `saveAssessment` | `{ issueKey, demoMode, category, status, rationale, owner }` | `Assessment` |
| `createFollowUpTasks` | `{ issueKey, categories }` | `{ created, skipped }` |
| `getPortfolio` | `{ demoMode }` | `Portfolio` |

All input is validated in `src/forge/validation.ts`.

### 5.2 Rovo actions

| Action | Input | Returns |
|---|---|---|
| `get-change-impact` | `issueKey` | Coverage, risk, readiness, gaps, categories, history, evidence |
| `get-similar-changes` | `issueKey` | Prior changes and their outcomes |
| `get-assessment-draft` | `issueKey` | Deterministic cited draft with readiness gates |
| `get-portfolio-overview` | optional `projectKey` | Tiles, ranked changes, collisions, systemic gaps |

## 6. UI

- One Custom UI bundle. The Forge context type selects the issue panel or the portfolio page.
- Theming: `view.theme.enable()`; colour, type, spacing and radius use Atlassian design tokens, so the app looks like Jira in light and dark.
- `static/ui/src/theme.css` holds fallback token values for the local preview. The live Jira theme always wins.
- Panel: readiness verdict, coverage, risk and gates, tabs (Impact map, Records, History, Evidence), actions, safety footer.
- The impact map is a tree of the change, its impact areas and their records. Unassessed areas come first, and the assessment form opens under its row.
- The panel sets no `viewportSize`, so Jira resizes it to its content. It opens no modals for that reason.
- Portfolio: summary line, approval queue with readiness filters, coverage heatmap, collisions, systemic gaps, safety footer.
- Status is never colour alone: every state has an icon and a text label.
- Tabs follow the WAI-ARIA pattern (arrow keys, Home, End).
- Layout works from a 360 px Jira sidebar to a wide global page with no horizontal page scroll.

## 7. Demo data

`src/fixtures/demoGraph.json` holds CHG-101, a supplier change: 7/10 covered, High 51, blind spots stability (STB-3), regulatory (REG-2), labeling; prior change CHG-077 led to CAPA-14; open deviation DEV-22.

`src/fixtures/demoPortfolio.json` adds five synthetic changes that share records with CHG-101:

| Key | Type | Readiness | Risk | Coverage |
|---|---|---|---|---|
| CHG-102 | Equipment | Not ready | High 51 | 4/7 |
| CHG-101 | Supplier | Not ready | High 51 | 7/10 |
| CHG-105 | Document | Not ready | Medium 19 | 2/3 |
| CHG-103 | Process | Needs attention | Low 5 | 8/8 |
| CHG-104 | Method | Ready | Low 0 | 5/5 |
| CHG-106 | Equipment | Ready | Low 0 | 7/7 |

Seven collisions: BR-2 (CHG-101, 102, 103), EQ-9, REG-2, SOP-12, SOP-31, STB-3, VAL-7.

## 8. Requirements

| Req | Requirement | Acceptance |
|---|---|---|
| REQ-001 | Live impact graph from Jira links | Batched, depth 3, 150 cap, inaccessible links reported |
| REQ-002 | Category matrix and coverage | CHG-101 is 7/10 |
| REQ-003 | Blind spots and silent links | CHG-101 blind spots are exactly stability, regulatory, labeling |
| REQ-004 | Assessments saved per change in KVS | "Not impacted" without rationale is rejected |
| REQ-005 | Similar prior changes with outcomes | CHG-077 and CAPA-14 surface for CHG-101 |
| REQ-006 | Explainable risk score | CHG-101 is High 51; Medium 37 after stability is assessed |
| REQ-007 | Public evidence in a separate lane | Never changes risk; every match cites its Jira context |
| REQ-008 | Deterministic cited draft | Draft cites keys, gates and evidence, ends with the human-review line |
| REQ-009 | Approval readiness gates | CHG-101 is blocked with 2 blockers and 2 warnings |
| REQ-010 | Portfolio page | Demo counts, order, heatmap, collisions and systemic gaps as in section 7 |
| REQ-011 | Follow-up tasks for blind spots | One task per category, deduplicated by label |
| REQ-012 | Safety wording | Footer on every view; never claims approval or validation |
| REQ-013 | Theme-aware UI | Light and dark render with no raw colours |
| REQ-014 | Live portfolio stays within budget | One JQL list query, 20 cap, 4 concurrent analyses, failures reported |
| REQ-015 | Rovo agent with four GET actions | Payloads under 8 KB; portfolio action takes an optional project key |
| REQ-016 | Demo mode with zero setup | Panel and portfolio work on an empty site |
| REQ-017 | Input validation and UI quality | Invalid keys and categories rejected; no console errors; keyboard tabs |

## 9. Non-goals

- No approval workflow, e-signature or validated system of record.
- No live external API calls; public evidence is a checked-in snapshot.
- No Confluence, Teamwork Graph or Bitbucket modules.
- No claim of 21 CFR Part 11 compliance or GxP validation.
