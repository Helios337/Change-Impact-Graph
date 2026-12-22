# Devpost submission text

## Project name

Change Impact Graph

## One line

Open a change request in Jira and see everything it could touch, which required impact areas nobody has assessed, and whether it is ready for approval review; then see every open change at once, blocked ones first, with the records they collide on.

## The problem

In pharma and medical-device manufacturing, every proposed change needs a change-control impact assessment. A new supplier, an equipment swap, or a process tweak can affect validation, stability, labeling, regulatory commitments, training, batch records, and supplier quality agreements.

Today QA teams assemble that picture from memory, spreadsheets, email, and document folders. The people who know the history are often not in the room. Missed impacts surface later as deviations, CAPAs, failed inspections, and warning letters. Inadequate investigations and weak change control are recurring inspection findings.

## Who it is for

- QA change-control owners.
- Manufacturing and QC engineers.
- Regulatory affairs.
- Validation leads.
- Small and mid-size pharma, biotech, CDMOs, and medical-device makers that keep quality records in Jira and Confluence.

## What it does

The app adds a **Change Impact** panel to every Jira change request and a **Change Impact Portfolio** page under Apps in the Jira sidebar.

On the change request:

1. **Approval readiness.** Five gates sit at the top of the panel: two blockers (every required category assessed, no linked record left unassessed) and three warnings (open deviations, risky history, records the user cannot see). Each failing gate names the exact categories or Jira keys. The verdict is "Not ready for approval", "Needs attention" or "Ready for approval review". It never says "approved".
2. **Impact map.** A tree runs from the change to its impact areas to the linked records in each. Unassessed areas come first, with the reason each is required, and are assessed right there. The areas are risk, documentation, training, validation, equipment, supplier, stability, regulatory, labeling, batch record.
3. **Completeness check.** A transparent matrix says which categories are required for this change type. The panel lists the blind spots: required categories with no assessment.
4. **Silent links.** If a linked record exists in a required category and nobody assessed it, the panel warns: "linked but unassessed."
5. **Assessments.** A reviewer records Impacted or Not impacted, a rationale, and an owner. Coverage, risk and readiness update immediately. Assessments are saved per change in Forge key-value storage.
6. **History.** Prior closed changes are matched by shared supplier, equipment, or SOP neighbours. The panel surfaces their deviation and CAPA outcomes with the shared records as evidence.
7. **Draft.** A deterministic, cited assessment draft is generated from the graph and the recorded assessments. It can be copied or polished by Rovo.
8. **Public evidence, kept separate.** A checked-in openFDA snapshot adds recall and shortage signals that explicitly match the product or material name. Each item shows its record ID, official URL, the exact Jira key and summary that matched, suggested review areas, and a confidence level. It never changes the Jira risk score and never implies that this change will repeat a past outcome.
9. **Follow-up tasks.** One click creates a task for each unassessed required category, linked to the change, with deduplication.

Across the portfolio:

1. **Approval queue.** Every open change, not-ready first, then by risk score, with readiness, risk, coverage and what to look into. It filters by readiness.
2. **Coverage heatmap.** One row per change, one column per impact category. Each cell is covered, silent link, gap or not required, shown with an icon and a label, never colour alone.
3. **Change collisions.** Records such as an SOP, a batch record or a stability study that two or more open changes touch directly. These are the changes that should be assessed together.
4. **Systemic gaps.** Impact categories left uncovered across changes, most widespread first, so QA can see a training or regulatory gap that is a process problem, not a one-off.

And in Rovo:

1. **Change Impact Analyst.** The agent reads the same engine output through four GET actions. It answers "Is CHG-101 ready?" with the readiness verdict and a cited draft, and "Which open changes are blocked, and what collides?" with the portfolio. It never decides impact and always ends with "Requires human review and approval."

The UI uses Atlassian design tokens throughout, so it follows Jira's light and dark themes, and it is fully keyboard accessible.

## How it uses Forge and Jira

- **Forge app** with a `jira:issuePanel` and a `jira:globalPage`, served by one Custom UI bundle. React, with no UI library. No external hosting.
- **Forge bridge**: `view.theme.enable()` for light and dark themes, `router.open` to jump from the map or portfolio to a Jira issue.
- **Forge functions** (Node 24) expose the resolver and the Rovo action handlers.
- **Jira REST API** through `requestJira` as the signed-in user. Linked issues are fetched in batches with JQL, pagination, a depth cap of 3, and a 150-issue cap. The portfolio lists open changes with one JQL query and analyses up to 20, four at a time.
- **Forge KVS** stores one assessment document per change. `storage:app` scope.
- **Public evidence** is a curated openFDA snapshot checked into the app (`src/fixtures/openfdaSnapshot.json`), retrieved 2026-12-21. No live external API is called at demo time, so the panel cannot break when an external service is slow or unavailable.
- **Rovo** uses one `rovo:agent` and four `action` modules with `actionVerb: GET`: `get-change-impact`, `get-similar-changes`, `get-assessment-draft`, `get-portfolio-overview`.
- **Scopes:** `read:jira-work`, `write:jira-work`, `storage:app`. No Confluence or Teamwork Graph scopes.

## How this meets the technology requirement

The main requirement is a Forge app that integrates with at least one Atlassian product or platform capability. This app is a Forge app with a `manifest.yml`, a `jira:issuePanel` and a `jira:globalPage` Custom UI module, five Forge functions, four Rovo actions and a `rovo:agent` module.

It integrates with Jira in four ways:

1. The issue panel reads the current issue and its linked records through the Jira REST API, as the signed-in user.
2. The resolver writes assessments to Forge key-value storage with the `storage:app` scope.
3. The follow-up button creates Jira issues in the same project, with `write:jira-work`.
4. The portfolio page lives under Apps in the Jira sidebar and queries open change requests with JQL.

It integrates with Rovo through the `rovo:agent` module and four `action` modules with `actionVerb: GET`. All of it runs on Forge. There is no external server, database, or hosting.

## Rule-based vs AI

The facts are rule-based:

- Category matrix.
- Required categories.
- Coverage.
- Blind spots and silent links.
- Jaccard similarity on shared neighbours.
- Risk score with a published formula.
- Approval readiness gates.
- Portfolio ranking, collisions and systemic gaps.
- Deterministic draft template.
- Public evidence matching by explicit product, ingredient, company or manufacturer phrases, with the exact Jira key and summary that matched, conservative aliases, snapshot validation warnings, and a stated confidence.

Rovo is optional and only polishes the draft. It cannot change the facts, cannot mark something as not impacted, and cannot invent records. The panel works with Rovo disabled. Public evidence is a separate layer: it is never fed into the risk formula, and a public recall or shortage is not treated as proof that this change caused or will cause the same outcome.

## Safety and positioning

- Decision support with human approval. Not an autonomous decision.
- Not 21 CFR Part 11 compliant or GxP validated. Jira is not natively Part 11 compliant for signatures. Customers validate their own use.
- Synthetic Jira demo data. Public evidence is a curated openFDA snapshot of public records. No patient or production data.
- The required-category matrix is a configurable heuristic, not regulatory advice.
- Public FDA records are shown as signals only: `Public evidence signal only; not a causal determination or regulatory conclusion.` They do not change the risk score and do not establish causality.
- Filing strategy questions are routed to Regulatory Affairs.

## Category

Apps for Specialized Industries: healthcare, pharma, life sciences.

## Bonus

Best Agents (Rovo). The app includes a `rovo:agent` with four reusable GET actions backed by the same rule-based engine, covering a single change and the whole portfolio.

## What is new

Quality-management vendors integrate with Confluence from outside. This app lives inside the Jira issue where the change record already is, uses the linked context, and makes every conclusion explainable. The portfolio adds a view no spreadsheet gives: which open changes collide on the same records. It is not a chatbot and not an LLM that guesses impact. It also keeps public evidence in its own lane, so a recall headline cannot silently inflate the Jira risk score.

## Links

- Installation link: https://developer.atlassian.com/console/install/364cf420-3456-4e02-906d-7e7a13bfd67e?signature=AYABeLWjQSr0iRMh7M3Z7YNBITYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB8M8EeHEtPmV54aTJ5e7HiAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNFja6gCzyBWtNY5ygIBEIA7Kk9AF%2BpwFXLMqimfsvDBFJzYjsm2N27r%2F80ayoRoCJSz1BRLRwusVSbngUhqMEYDb8xXS1983jsDGiUAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGLi4QaRCC%2BKnNDJGUarjZOAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMptUhcP5DD3VD%2FYXvAgEQgDvd4kiZKCjKyvRHyMovjDQI2tpTiydGTHQdeVRrc4SG6RRMwyNWtRtiToYSjZI0xRPVC4m54yx5s8MtxAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfnjsn9EEnjA%2BEokngv1BXAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxXMpi3vDX0cAPhWS4CARCAOxFVpC59dRkL%2FKZdhyXmglUx966UgSvFFde2TksYRktx1Be5iTVoE2%2F17p6xtKJ82rO%2FNl%2F%2BwAwcHOAuAgAAAAAMAAAQAAAAAAAAAAAAAAAAACVmmpqvQY%2FhCAazhIzVFjf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKl%2Be5T%2FkUOyZcdWrkYNIfZfXe3m%2FQvvD4DKx1m5FF9nSoRSxG350SgIS2afIn4R3DB%2FHCm%2Bx1b%2BunFs6%2BPQNSS8JU%3D&product=jira
- Demo video: `<PASTE YOUTUBE LINK>`
- Source: https://github.com/Helios337/Change-Impact-Graph
