# Judge instructions

**Change Impact Graph** is a Jira issue panel for pharmaceutical and medical-device change control. It shows what a proposed change could touch, which required impact categories are still unassessed, and what happened in similar prior changes.

**Decision support only.** A qualified human reviews and approves every assessment. This is not 21 CFR Part 11 compliant or GxP validated. All Jira demo records are synthetic. Do not use real patient or production data. Public FDA records are signals for human review, not proof of causality.

## Prerequisites

- A Jira Cloud site.
- Rovo is optional and only needed to try the **Change Impact Analyst** agent. The panel is fully usable without Rovo.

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
4. Check the expected result:
   - `7/10` required categories covered.
   - `High risk` with score `51`.
   - Blind spots: Stability (`STB-3`), Regulatory (`REG-2`), Labeling (no linked record).
   - Prior change `CHG-077` with outcome `CAPA-14` (particle size OOS).
   - Public evidence: three checked-in openFDA signals match the product or material. One is a microcrystalline cellulose excipient recall, one is a metformin ER recall, and one is a metformin ER shortage notice. Each shows the exact Jira key and summary that matched, plus suggested review areas. The snapshot is not live data and does not change the risk score.
5. Click **Assess** on Stability. Choose **Impacted**, add a rationale, and save.
6. The coverage changes to `8/10`, the risk changes to `Medium`, and the Stability blind spot disappears.
7. Click **Copy assessment draft** to see the deterministic, cited draft, including public evidence citations and disclaimers.

The demo banner says `Synthetic data`. That is intentional.

## Path B: live Jira data

Use this to show the panel reading real Jira links. It requires write access to one project.

1. Create or pick a Jira project.
2. Run the optional seed script from `seed/` with a Jira API token. See `seed/README.md`.
3. Open the created change request. It has the `kind-change` and `ctype-supplier` labels.
4. In the panel, click **Use live data**.
5. The panel now reads the issue and its links as the signed-in user. The graph is capped at depth 3 and 150 issues.
6. Record assessments. They are saved per change in Forge KVS.
7. Click **Create follow-up tasks** to create one task per unassessed required category. The button deduplicates by label `cig-followup-<changeKey>-<category>`.

If an issue is not labelled `kind-change`, the panel stays in demo mode and explains why.

## Rovo agent

If your site has Rovo:

1. Open Rovo chat.
2. Choose the **Change Impact Analyst** agent.
3. Ask: `Assess CHG-101`.
4. The agent calls `get-change-impact`, `get-similar-changes` and `get-assessment-draft` as needed.
5. Expected: a cited draft with summary, impacted areas, blind spots, history, follow-ups, public evidence signals with official URLs and matched Jira context, and the line `Requires human review and approval.`

The agent never decides that something is not impacted, never invents records, and refuses regulatory conclusions. It points filing questions to Regulatory Affairs. Public evidence is cited separately from Jira records, with the exact Jira key and summary that matched, the disclaimer `Public evidence signal only; not a causal determination or regulatory conclusion.`, and suggested review areas marked as suggestions only. If the snapshot has no match, the agent says so instead of guessing. If snapshot validation rejects a record, the agent mentions the warning and that the Jira analysis is unchanged.

If Rovo is not available on your site, the panel still works. The agent is an optional drafting layer.

## How it works

```text
Jira issue
  └─ jira:issuePanel (Custom UI React)
       └─ Forge resolver (Node)
            ├─ src/engine       pure TypeScript: graph, rules, history, risk, draft, evidence matching
            ├─ src/forge/jira   batched JQL traversal as the user
            ├─ src/forge/evidence checked-in openFDA snapshot loader
            ├─ src/forge/store  Forge KVS assessments
            └─ src/forge/tasks  follow-up issue creation with dedupe
  └─ Rovo agent -> GET actions -> the same engine
```

- Facts and numbers are rule-based. No LLM decides impact.
- Rovo only drafts prose from the engine output, with issue-key citations.
- The required-category matrix is one editable file: `src/engine/categories.ts`.
- Public evidence comes from `src/fixtures/openfdaSnapshot.json`, retrieved 2026-12-21. It is a curated snapshot, not a live API call. Matching is explicit phrase matching with conservative aliases and a confidence level. Each result records the exact Jira key and summary that matched. Suggestions are display-only. Evidence never changes the risk score. Malformed records are rejected with visible warnings.

## Known limitations

- The panel is a Jira issue panel. It is not a full eQMS, document-control system, or e-signature product.
- The live graph is depth 3 and capped at 150 issues.
- Confluence enrichment and Teamwork Graph are not implemented.
- Public evidence is a checked-in openFDA snapshot retrieved 2026-12-21, not a live feed. It can be stale or incomplete. It is a review prompt, not a causal or regulatory conclusion.
- No dark theme.
- The app is not 21 CFR Part 11 compliant or GxP validated. Customers validate their own use.
- The Jira demo uses fictional suppliers and a generic drug name. Public evidence records are real public FDA records and include company names. No patient or production data is used.

## Troubleshooting

| Symptom | What to do |
|---|---|
| Panel is missing | Open the **Apps** menu on the issue. Confirm the app is installed in Jira. Refresh. |
| Panel says `Impact map unavailable` | The resolver failed. If you have Forge CLI access, run `forge logs -e development`. |
| Live mode says the issue is not a change | Add the `kind-change` and `ctype-<type>` labels, or use demo mode. |
| Rovo agent is missing | Rovo may not be enabled on the site. The panel does not depend on it. |
| Follow-up task creation fails | The user needs Create Issues permission in the project. The button is only shown in live mode. |
