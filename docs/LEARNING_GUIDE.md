# Change Impact Graph: a first-principles learning guide

This guide explains Atlassian, Jira, Forge, and the Change Impact Graph project from the ground up.

It is written for someone who can use a computer but is new to Atlassian app development and pharmaceutical change control.

## 1. The shortest explanation

Atlassian makes software that helps teams plan work, record knowledge, track progress, and serve customers.

Jira is Atlassian's work-tracking system.

Forge is Atlassian's platform for building secure apps that run inside or beside Atlassian products.

This project is a Forge app inside Jira.

It looks at a change request, follows its linked quality records, finds impact areas that have not been assessed, calculates an explainable risk signal, and tells a human whether the change is ready for approval review.

It does not approve changes and it does not replace QA or Regulatory Affairs judgement.

> **Decision support only. A qualified human must review and approve every assessment.**
>
> **Not 21 CFR Part 11 compliant or GxP validated.**

## 2. Atlassian from first principles

### What problem does Atlassian solve?

Teams produce work, but the information needed to do that work is usually scattered across conversations, documents, spreadsheets, tickets, and personal memory.

Atlassian's products give teams shared places where work and context can be recorded, connected, searched, and moved through a process.

Atlassian describes its mission as helping teams change the world through open work.

The important idea is not one particular product.

The important idea is a shared system where a team can answer four questions.

1. What are we trying to do?
2. Who is responsible?
3. What is the current state?
4. What information or decision is blocking progress?

Atlassian's company overview and investor FAQ explain this team-work focus and the role of products such as Jira and Confluence.

Sources: [Atlassian company overview](https://www.atlassian.com/company) and [Atlassian investor FAQ](https://investors.atlassian.com/resources/investor-faqs/).

### The Atlassian product family in plain language

| Product or platform | Plain-language job | Example question it helps answer |
| --- | --- | --- |
| Jira | Track work as issues and move it through statuses | What work is open, blocked, or done? |
| Confluence | Write and share team knowledge | What is the process or design decision? |
| Jira Service Management | Manage requests, incidents, and service work | Who needs help and what is the response status? |
| Trello | Organize work visually as cards and lists | What is in the backlog, doing, or done? |
| Bitbucket | Host and collaborate on source code | What changed in the code and who reviewed it? |
| Forge | Build apps that extend Atlassian Cloud products | How can we add a custom workflow or view? |

The products are useful together because a work item can point to the knowledge, code, service request, or evidence related to it.

### A photo stop

Use the images and team examples on the [Atlassian company page](https://www.atlassian.com/company) as a visual introduction to the people and teams Atlassian's products are designed to support.

## 3. What Jira is

The basic Jira unit is an **issue**.

An issue is a structured record with a key, summary, description, status, labels, links, and other fields.

For example, `CHG-101` can be an issue representing a proposed supplier change.

Jira is more than a list of tasks because issues can be connected.

Those connections are the beginning of a graph.

```mermaid
flowchart LR
  C[CHG-101\nSupplier change] --> S[SOP-12\nProcedure]
  C --> V[VAL-7\nValidation]
  C --> SUP[SUP-4\nSupplier]
  C --> STB[STB-3\nStability]
  C --> REG[REG-2\nRegulatory]
  C --> DEV[DEV-22\nOpen deviation]
  CHG077[CHG-077\nPrior change] --> CAPA[CAPA-14\nCorrective action]
  CHG077 --> SUP
```

Read the picture as follows.

`CHG-101` is the starting point.

The arrows are Jira issue links.

The linked issues are records that may be affected by the change or may contain signals about the change.

The prior change and CAPA are history, not current impact records.

## 4. What Forge is

Forge is Atlassian's cloud app development platform.

It lets a developer build an app without separately operating a web server, database, authentication layer, and scaling system for the normal Atlassian use case.

Atlassian describes Forge as infrastructure that is provisioned, managed, monitored, and scaled by Atlassian.

Forge apps are assembled from a few important pieces.

```mermaid
flowchart TB
  U[User in Jira] --> UI[Forge UI module]
  UI --> B[Forge bridge invoke]
  B --> R[Resolver function]
  R --> A[Adapter layer]
  A --> J[Jira REST API]
  A --> K[Forge KVS]
  R --> E[Pure engine]
  E --> O[Analysis result]
  O --> UI
```

### The pieces in this project's Forge app

| Piece | Meaning in this project |
| --- | --- |
| `jira:issuePanel` | Adds the Change Impact panel to a Jira issue |
| `jira:globalPage` | Adds the portfolio page for many changes |
| Custom UI | React interface built under `static/ui` |
| Resolver | Validates requests and delegates work to the Forge layer |
| Jira adapter | Reads issues and links from Jira as the signed-in user |
| KVS | Stores one assessment document per change |
| Pure engine | Calculates graph groups, coverage, risk, history, and readiness |
| Rovo actions | Expose small GET-only analysis actions to the Change Impact Analyst |

Forge's official platform guide explains the runtime, resolver, storage, Custom UI, bridge, and Atlassian API pieces.

Source: [The Forge platform](https://developer.atlassian.com/platform/forge/introduction/the-forge-platform/).

The official resolver guide explains how a Custom UI invokes backend functions through the Forge bridge.

Source: [Forge resolver](https://developer.atlassian.com/platform/forge/runtime-reference/forge-resolver/).

## 5. The problem this project solves

In regulated work, a change is rarely isolated.

Changing a supplier may affect procedures, validation, stability, regulatory submissions, labels, training, and batch records.

A spreadsheet can list these areas, but it is easy to miss a linked record or forget to record why an area was considered not impacted.

The app turns that problem into four questions.

```mermaid
flowchart LR
  A[What is linked?] --> B[What categories are required?]
  B --> C[What has been assessed?]
  C --> D[What blocks approval review?]
```

The app's product boundary is decision support.

The word **ready** means **ready for approval review**, not approved.

## 6. The data model in ordinary language

### Change request

A Jira issue labelled `kind-change` and typed with a `ctype-*` label.

Example: `CHG-101`, a supplier change.

### Record

A linked Jira issue representing something the change may touch.

Examples include a standard operating procedure, supplier, piece of equipment, validation record, stability record, or label.

### Category

An impact area used to organize records and decide what must be reviewed.

The categories are risk, documentation, training, validation, equipment, supplier, stability, regulatory, labeling, and batch record.

### Assessment

A human's recorded decision for one category.

The status is `impacted`, `not-impacted`, or `not-assessed`.

An impacted assessment covers the category.

A not-impacted assessment covers the category only when it has a non-empty rationale.

### Blind spot

A required category that is not covered.

It may be completely unassessed or it may say not impacted without explaining why.

### Silent link

A special blind spot where a linked record exists but nobody has assessed the category.

This matters because the system has evidence that something is connected, but no human has recorded the impact judgement.

## 7. A complete worked example: CHG-101

The demo story is a supplier change for microcrystalline cellulose in a generic Metformin ER product.

The category matrix requires ten categories.

Seven are covered when the demo loads.

Three are blind spots.

The three blind spots are stability, regulatory, and labeling.

Stability and regulatory already have linked records, so they are silent links.

Labeling has no linked record in the demo.

```text
Required categories: 10
Covered categories:   7  ██████████████░░░░░░ 70%
Blind spots:          3  stability, regulatory, labeling
Silent links:         2  stability, regulatory
Open deviations:      1  DEV-22
History flags:        1  CHG-077 led to CAPA-14
```

The app does not say that the change is dangerous.

It says that the records contain unresolved review signals.

## 8. How the graph calculation works

The engine starts at the change issue and follows Jira links in both directions.

The traversal is breadth-first, which means it visits all nearby records before moving farther away.

The live adapter traverses up to depth 3 and caps the graph at 150 issues.

The pure engine is intentionally separate from Forge so it can be tested without Jira or network access.

```mermaid
flowchart TD
  R[Depth 0\nCHG-101] --> D1A[Depth 1\nSUP-4]
  R --> D1B[Depth 1\nSOP-12]
  R --> D1C[Depth 1\nSTB-3]
  D1A --> D2A[Depth 2\nPrior change or related record]
  D1B --> D2B[Depth 2\nTraining record]
  D2A --> D3[Depth 3\nHistorical signal]
```

The cap and depth are safety boundaries.

They keep the app's response predictable and make it visible when the graph was truncated or a linked issue was unreadable.

## 9. How coverage works

Coverage is a fraction.

```text
coverage = covered required categories / all required categories
```

For `CHG-101`:

```text
coverage = 7 / 10 = 70%
```

An assessment is covered when either of these is true.

```mermaid
flowchart TD
  Q[Is there an assessment?] -->|No| N[Not covered]
  Q -->|Yes| S{Status}
  S -->|Impacted| Y[Covered]
  S -->|Not impacted| R{Rationale has text?}
  R -->|Yes| Y
  R -->|No| N
  S -->|Not assessed| N
```

This is why the app rejects `Not impacted` without a rationale.

The rationale is the explanation that makes the human decision reviewable.

## 10. How the risk score works

The score is deliberately transparent.

```text
score = 8 x silent links
      + 6 x uncovered required categories
      + 5 x open deviations on linked records
      + 12 x similar prior changes with a CAPA or deviation
```

For the demo:

```text
score = 8 x 2 + 6 x 3 + 5 x 1 + 12 x 1
      = 16 + 18 + 5 + 12
      = 51
```

That falls into the High band because High starts at 50.

The score is a review signal, not a probability of failure and not a regulatory conclusion.

```text
Risk score for CHG-101

Silent links             16  ████████████████
Uncovered categories     18  ██████████████████
Open deviation            5  █████
Prior change outcome     12  ████████████
Total                    51  ███████████████████████████████████████████████████
```

Any silent link, gap, or history flag raises the minimum band to Medium even when the arithmetic score would otherwise be Low.

Public FDA evidence never enters this score.

## 11. How approval readiness works

Readiness is a set of gates, not one mysterious number.

```mermaid
flowchart TD
  C[Coverage gate\nNo blind spots] --> S[Silent-link gate\nNo unassessed linked records]
  S --> D[Open-deviation warning]
  D --> H[History warning]
  H --> V[Visibility warning]
  V --> O[Ready for approval review]
  C -. fails .-> B[Blocked]
  S -. fails .-> B
  D -. fails .-> A[Needs attention]
  H -. fails .-> A
  V -. fails .-> A
```

The two blocker gates are coverage and silent links.

Open deviations, history, and visibility are warnings.

The resulting labels are `Not ready for approval`, `Needs attention`, and `Ready for approval review`.

## 12. Why public evidence is separate

The demo includes a checked-in openFDA snapshot.

The app matches explicit product, ingredient, company, or manufacturer phrases against the snapshot.

Every match records its source, URL, matched Jira key, matched phrase, provenance, and disclaimer.

The evidence panel is a separate lane.

```mermaid
flowchart LR
  J[Jira records] --> A[Core analysis\ncoverage, risk, readiness]
  F[Checked-in openFDA snapshot] --> E[Evidence panel\nreview signal]
  E -. never changes .-> A
```

A recall or shortage signal can prompt a reviewer to inspect supplier, stability, regulatory, labeling, quality, or validation areas.

It cannot prove causation and it cannot decide that a product or supplier is unsafe.

## 13. How the code is organized

```text
static/ui/       React interface shown in Jira
src/engine/      Pure TypeScript rules and calculations
src/forge/       Jira, KVS, fixtures, and adapter code
src/resolvers/   Input validation and delegation
src/actions/     Small GET-only Rovo actions
src/fixtures/    Demo graph, portfolio, and evidence snapshot
tests/           Engine and integration-style verification
manifest.yml     Forge modules, permissions, and runtime declaration
```

The most important boundary is this one.

```mermaid
flowchart LR
  F[Forge adapters\nI/O allowed] --> E[Engine\nPure TypeScript]
  E --> F
  UI[React UI] --> R[Resolvers]
  R --> F
  R --> E
```

`src/engine` does not import Forge packages and does not perform I/O.

That makes the core decision logic fast, deterministic, and easy to test.

## 14. What happens when a user saves an assessment

1. The user opens the issue panel for a change.
2. The panel requests the current analysis.
3. The resolver validates the input.
4. The Forge adapter loads Jira data or the demo fixture.
5. The engine builds the graph and evaluates categories, risk, history, and readiness.
6. The user records a status, rationale, and owner for a category.
7. The resolver saves the assessment in Forge KVS.
8. The engine recomputes the analysis immediately.
9. The panel updates coverage, risk, blind spots, and readiness without a full page refetch.

## 15. Portfolio view

The issue panel answers, "What is happening with this one change?"

The portfolio page answers, "What is happening across all open changes?"

It lists open change requests, puts blocked changes first, shows a category heatmap, finds systemic gaps, and identifies collisions.

A collision is a direct shared asset touched by two or more open changes.

```mermaid
flowchart TB
  P[Open change portfolio] --> Q1[CHG-101]
  P --> Q2[CHG-102]
  P --> Q3[CHG-103]
  Q1 --> BR[BR-2\nShared batch record]
  Q2 --> BR
  Q3 --> BR
  BR --> C[Collision\nthree open changes touch one asset]
```

This helps a QA manager notice when separate changes may invalidate each other's assumptions.

## 16. Rovo in this project

Rovo is the conversational layer.

The Change Impact Analyst can call small GET actions that use the same engine as the panel.

The actions return change impact, similar changes, an assessment draft, or a portfolio overview.

Rovo is not a second source of truth.

It is another way to ask for the same explainable analysis.

The agent must cite Jira issue keys, say when a record is missing, keep public evidence separate, and end with the human-review wording.

## 17. Practice exercises

### Exercise A: Find the blind spots

Suppose a change has six required categories.

Four are assessed as impacted, one is assessed as not impacted with a rationale, and one has a linked record but no assessment.

What are the coverage and silent-link counts?

### Exercise B: Compute the score

Suppose a change has one silent link, two uncovered categories, one open deviation, and no history flag.

Use the formula to calculate the score and band.

### Exercise C: Readiness

Suppose coverage passes, silent links pass, but there is an open deviation and the graph was not truncated.

Is the change blocked, needs attention, or ready for approval review?

### Exercise D: Evidence boundaries

Suppose the openFDA snapshot contains a shortage record that matches the product name.

Can that record increase the risk score by itself?

What should the reviewer do with it?

## 18. Quiz

### Questions

1. What is the basic work record in Jira?
2. What is Forge responsible for in this project?
3. What makes a category covered when its status is not impacted?
4. What is a silent link?
5. Why does the app follow Jira links?
6. What is the risk score intended to be?
7. What two readiness gates are blockers?
8. Does public evidence change the risk score?
9. What is a collision in the portfolio?
10. Does `Ready for approval review` mean approved?

### Answer key

1. An issue.
2. It hosts and connects the Jira UI, resolver functions, storage, and Atlassian APIs for the app.
3. It needs a non-empty rationale.
4. A required category with a linked record but no assessment.
5. To discover records and signals that the change may affect.
6. An explainable review signal based on visible factors.
7. Coverage and silent links.
8. No.
9. Two or more open changes directly touch the same shared asset.
10. No, a qualified human must still review and approve the assessment.

## 19. Suggested learning path

1. Read the Atlassian company overview.
2. Open the project's demo mode and inspect `CHG-101`.
3. Find the three blind spots in the panel.
4. Open the records tab and compare the graph with the category list.
5. Save a rationale for one blind spot and observe the immediate recomputation.
6. Recalculate the risk score by hand.
7. Open the portfolio page and find a collision.
8. Read `src/engine/rules.ts` after you understand the formula in this guide.
9. Run `npm run check` and compare the tests with the rules you learned.

## 20. Source and project references

- [Atlassian company overview](https://www.atlassian.com/company)
- [Atlassian investor FAQ](https://investors.atlassian.com/resources/investor-faqs/)
- [Jira overview](https://www.atlassian.com/software/jira)
- [Forge platform](https://developer.atlassian.com/platform/forge/introduction/the-forge-platform/)
- [Forge resolver](https://developer.atlassian.com/platform/forge/runtime-reference/forge-resolver/)
- [Project specification](SPEC.md)
- [Project README](../README.md)

The repository instructions refer to `docs/TRACE.md`, but that file is not present in this checkout.

This guide therefore maps its explanations to the available specification and source files rather than inventing trace entries.
