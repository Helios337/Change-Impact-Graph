# Judge instructions

**Change Impact Graph** brings pharmaceutical and medical-device change control into Jira.
The issue panel shows what a proposed change could touch, which required impact categories are still unassessed, what happened in similar prior changes, and whether the change is ready for approval review.
The portfolio page shows every open change at once: which are blocked, which gaps repeat, and which records several changes touch at the same time.

**Decision support only.** A qualified human reviews and approves every assessment. This is not 21 CFR Part 11 compliant or GxP validated. All Jira demo records are synthetic. Do not use real patient or production data. Public FDA records are signals for human review, not proof of causality.

## Prerequisites

- A Jira Cloud site.
- Rovo is optional and only needed to try the **Change Impact Analyst** agent. The panel and the portfolio page are fully usable without Rovo.

## Install

Open the installation link:

```text
https://developer.atlassian.com/console/install/364cf420-3456-4e02-906d-7e7a13bfd67e?signature=AYABeLWjQSr0iRMh7M3Z7YNBITYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB8M8EeHEtPmV54aTJ5e7HiAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNFja6gCzyBWtNY5ygIBEIA7Kk9AF%2BpwFXLMqimfsvDBFJzYjsm2N27r%2F80ayoRoCJSz1BRLRwusVSbngUhqMEYDb8xXS1983jsDGiUAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGLi4QaRCC%2BKnNDJGUarjZOAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMptUhcP5DD3VD%2FYXvAgEQgDvd4kiZKCjKyvRHyMovjDQI2tpTiydGTHQdeVRrc4SG6RRMwyNWtRtiToYSjZI0xRPVC4m54yx5s8MtxAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfnjsn9EEnjA%2BEokngv1BXAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxXMpi3vDX0cAPhWS4CARCAOxFVpC59dRkL%2FKZdhyXmglUx966UgSvFFde2TksYRktx1Be5iTVoE2%2F17p6xtKJ82rO%2FNl%2F%2BwAwcHOAuAgAAAAAMAAAQAAAAAAAAAAAAAAAAACVmmpqvQY%2FhCAazhIzVFjf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKl%2Be5T%2FkUOyZcdWrkYNIfZfXe3m%2FQvvD4DKx1m5FF9nSoRSxG350SgIS2afIn4R3DB%2FHCm%2Bx1b%2BunFs6%2BPQNSS8JU%3D&product=jira
```

Accept the requested scopes:

- `read:jira-work`: read the change request and its linked records.
- `write:jira-work`: create follow-up tasks when you click the button.
- `storage:app`: save assessments in Forge key-value storage.

The app installs into Jira. No external server or database is used.

## Path A: demo mode, no setup

This is the fastest path and works on any Jira site, including an empty one.

1. Open any Jira issue.
2. Find the **Change Impact** panel. If you do not see it, open the **Apps** menu on the issue.
3. The panel starts in **Demo data** mode and shows the synthetic CHG-101 supplier change.
4. Check the readiness verdict at the top:
   - `Not ready for approval`, `1 of 5` gates passed.
   - Blockers: coverage (Stability, Regulatory, Labeling) and silent links (`STB-3`, `REG-2`).
   - Warnings: open deviation `DEV-22` and prior change `CHG-077`.
5. Check the rest of the panel:
   - `7 of 10` areas assessed.
   - Risk score `High 51`.
   - **Impact map** tab: the blind spots Stability (`STB-3`), Regulatory (`REG-2`) and Labeling (no linked record) come first, then the assessed areas. Click a record key to see its details.
   - **History** tab: prior change `CHG-077` with outcome `CAPA-14` (particle size OOS).
   - **Evidence** tab: three checked-in openFDA signals match the product or material. One is a microcrystalline cellulose excipient recall, one is a metformin ER recall, and one is a metformin ER shortage notice. Each shows the exact Jira key and summary that matched, plus suggested review areas. The snapshot is not live data and does not change the risk score.
6. Click **Assess** on Stability. The form opens under that row. Choose **Impacted**, add a rationale, and save.
7. The coverage changes to `8 of 10`, the risk changes to `Medium 37`, Stability moves down to the assessed areas, and the readiness gates stop listing `STB-3`.
8. Click **Copy assessment draft** to see the deterministic, cited draft, including public evidence citations and disclaimers.

The panel is marked `Demo data` with the words `Synthetic records, not from Jira`. That is intentional.

## Path B: the portfolio page

1. Click **Portfolio** at the top of the panel, or open **Apps > Change Impact Portfolio** in the Jira sidebar.
2. With no live change requests on the site, the page shows the labelled demo portfolio of six changes.
3. Check the expected result:
   - Summary line: `6 open changes, 82% average coverage, 7 records shared between changes`.
   - Queue filters: All `6`, Not ready `3`, Needs attention `1`, Ready for review `2`.
   - **Approval queue**: `CHG-102`, `CHG-101` and `CHG-105` first (not ready), then `CHG-103`, then `CHG-104` and `CHG-106`.
   - **Impact coverage** heatmap: every cell has an icon and a label. CHG-101 shows `Record linked, not assessed` for Stability and `No record, not assessed` for Labeling.
   - **Change collisions**: `BR-2` is changed by `CHG-101`, `CHG-102` and `CHG-103`. Six more records are shared by two changes.
   - **Systemic gaps**: Training and Regulatory are each missing in two changes.
4. Switch Jira to dark mode. The panel and the page follow the theme.

## Path C: live Jira data

Use this to show the panel reading real Jira links. It requires write access to one project.

1. Create or pick a Jira project.
2. Run the optional seed script from `seed/` with a Jira API token. See `seed/README.md`.
3. Open the created change request. It has the `kind-change` and `ctype-supplier` labels.
4. In the panel, click **Use live data**.
5. The panel now reads the issue and its links as the signed-in user. The graph is capped at depth 3 and 150 issues.
6. Record assessments. They are saved per change in Forge KVS.
7. Click **Create N follow-up tasks** and confirm to create one task per unassessed required category. The button deduplicates by label `cig-followup-<changeKey>-<category>`.
8. Open the portfolio page and click **Use live data**. It lists up to 20 open `kind-change` issues, analysed as the signed-in user.

If an issue is not labelled `kind-change`, the panel stays in demo mode and explains why.

## Rovo agent

If your site has Rovo:

1. Open Rovo chat.
2. Choose the **Change Impact Analyst** agent.
3. Ask: `Assess CHG-101`.
4. The agent calls `get-change-impact`, `get-similar-changes` and `get-assessment-draft` as needed.
5. Expected: the readiness verdict first, then a cited draft with summary, impacted areas, blind spots, history, follow-ups, public evidence signals with official URLs and matched Jira context, and the line `Requires human review and approval.`

The agent never decides that something is not impacted, never invents records, and refuses regulatory conclusions. It points filing questions to Regulatory Affairs. Public evidence is cited separately from Jira records, with the exact Jira key and summary that matched, the disclaimer `Public evidence signal only; not a causal determination or regulatory conclusion.`, and suggested review areas marked as suggestions only. If the snapshot has no match, the agent says so instead of guessing. If snapshot validation rejects a record, the agent mentions the warning and that the Jira analysis is unchanged.

6. Ask: `Which open changes are blocked, and what collides?`
7. The agent calls `get-portfolio-overview` and answers with the blocked changes, the collisions and the systemic gaps.

If Rovo is not available on your site, the panel still works. The agent is an optional drafting layer.

## How it works

```text
Jira issue / Apps menu
  └─ jira:issuePanel + jira:globalPage (one Custom UI React bundle)
       └─ Forge resolvers (Node), every input validated
            ├─ src/engine       pure TypeScript: graph, rules, readiness, portfolio, history, risk, draft, evidence matching
            ├─ src/forge/portfolio one JQL list query, capped concurrent analysis
            ├─ src/forge/jira   batched JQL traversal as the user
            ├─ src/forge/evidence checked-in openFDA snapshot loader
            ├─ src/forge/store  Forge KVS assessments
            └─ src/forge/tasks  follow-up issue creation with dedupe
  └─ Rovo agent -> four GET actions -> the same engine
```

- Facts and numbers are rule-based. No LLM decides impact or readiness.
- Rovo only drafts prose from the engine output, with issue-key citations.
- The required-category matrix is one editable file: `src/engine/categories.ts`.
- Public evidence comes from `src/fixtures/openfdaSnapshot.json`, retrieved 2026-12-21. It is a curated snapshot, not a live API call. Matching is explicit phrase matching with conservative aliases and a confidence level. Each result records the exact Jira key and summary that matched. Suggestions are display-only. Evidence never changes the risk score. Malformed records are rejected with visible warnings.

## Known limitations

- This is a Jira app. It is not a full eQMS, document-control system, or e-signature product.
- The live graph is depth 3 and capped at 150 issues. The live portfolio analyses up to 20 open changes.
- Confluence enrichment and Teamwork Graph are not implemented.
- Public evidence is a checked-in openFDA snapshot retrieved 2026-12-21, not a live feed. It can be stale or incomplete. It is a review prompt, not a causal or regulatory conclusion.
- The app is not 21 CFR Part 11 compliant or GxP validated. Customers validate their own use.
- The Jira demo uses fictional suppliers and a generic drug name. Public evidence records are real public FDA records and include company names. No patient or production data is used.

## Troubleshooting

| Symptom | What to do |
|---|---|
| Panel is missing | Open the **Apps** menu on the issue. Confirm the app is installed in Jira. Refresh. |
| Portfolio is missing from **Apps** | Refresh Jira. New deploys reach existing installs automatically, so the entry appears once the latest version is live. |
| Panel says `Impact map unavailable` | The resolver failed. If you have Forge CLI access, run `forge logs -e development`. |
| Live mode says the issue is not a change | Add the `kind-change` and `ctype-<type>` labels, or use demo mode. |
| Rovo agent is missing | Rovo may not be enabled on the site. The panel does not depend on it. |
| Follow-up task creation fails | The user needs Create Issues permission in the project. The button is only shown in live mode. |
