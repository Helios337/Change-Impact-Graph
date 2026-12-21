# Smoke test

Use this to decide whether the product is working, not just whether it compiles.

Two layers:

1. **Local** - engine, rules, UI preview. No Atlassian account needed.
2. **Jira** - Forge resolver, installation, live links, KVS, issue panel.

## 1. Local checks

```bash
cd /Users/adi/Codegiest
source ~/.nvm/nvm.sh
nvm use
npm run status
```

Expected:

```text
OK   Node v24.24.0
OK   Forge CLI 16.2.0
OK   manifest.yml present
OK   app.id present
OK   Custom UI build present
OK   Backend dependencies installed
OK   UI dependencies installed
OK   Engine tests pass
OK   TypeScript clean
OK   Forge logged in
OK   forge lint clean
```

### Engine tests

```bash
npm test
```

Expected: `49 passed`.

The tests prove:

- Supplier change requires 10 categories.
- Coverage is 7/10 in the fixture.
- Blind spots are stability, regulatory and labeling.
- Stability and regulatory are silent links.
- Labeling stays a missing-record blind spot because the fixture has no labeling node.
- `CHG-077` is found with `CAPA-14`.
- `DEV-22` is counted as an open deviation.
- Risk starts high with score 51 and the expected factors.
- Saving a stability assessment raises coverage to 8/10 and clears the gap.
- Jira issue labels and links map to the graph.
- Public evidence matches by explicit phrases and conservative aliases, handles case and whitespace, rejects substring false positives, reports confidence, and preserves source ID and provenance.
- Each evidence result reports the exact Jira key and summary that matched, and excludes historical changes, CAPAs and deviations from product matching.
- Malformed snapshot records produce warnings and do not break the Jira analysis.
- Public evidence and suggested review areas do not change the risk score or assessments.
- Live issue descriptions feed evidence matching without new scopes.
- The deterministic draft cites the change, blind spots, evidence, history and public evidence.

### Visual check

```bash
npm run preview
```

Open `http://127.0.0.1:5173/?preview=1`.

Expected:

- Header `CHG-101`, `Supplier change`, `High risk`, `7/10 covered`.
- 19 issues in view, 10 categories.
- Diamonds on stability and regulatory.
- Dashed circle on labeling.
- `CHG-077` with `CAPA-14`.
- **External evidence** shows three public FDA signals with record IDs, source links, matched Jira keys and summaries, suggested review areas, retrieval dates and the text `does not change the Jira risk score`.
- Click `STB-3`; a detail card appears.
- Click **Assess** on Stability, choose Impacted, add a rationale, save.
- Coverage becomes `8/10`, risk becomes `Medium`, the Stability gap disappears.
- Click **Copy assessment draft**; the clipboard contains a cited draft.
- Open `http://127.0.0.1:5173/?preview=1&evidence=none` to check the no-evidence state: the panel says `No matching public evidence found in the checked-in snapshot`, and risk stays at 51.

Stop with `Ctrl+C`.

## 2. Jira checks

```bash
cd /Users/adi/Codegiest
source ~/.nvm/nvm.sh
nvm use

npm --prefix static/ui run build
forge lint
forge deploy -e development
forge install --site your-site.atlassian.net -p Jira -e development
```

Expected:

- Deploy prints a version.
- Install prints the site URL.
- `forge install list` shows the installation as `Up-to-date`.

### Demo mode in Jira

1. Open any Jira issue.
2. Find the **Change Impact** panel.
3. Confirm the banner says `Demo scenario` and `Showing CHG-101 on <your real issue key>`.
4. Confirm `7/10`, three blind spots, and `CHG-077 -> CAPA-14`.
5. Confirm **External evidence** shows three checked-in public signals, the exact Jira key and summary that matched, suggested review areas marked as suggestions only, and that the snapshot is not live data.
6. Record a stability assessment. Coverage changes to `8/10`.
7. Reload the issue. The assessment persists in the demo KVS key.
8. Check DevTools Console for errors.

### Live mode in Jira

1. Seed the optional live data: see `seed/README.md`.
2. Open the created change request with the `kind-change` label.
3. Click **Use live data**.
4. Confirm the banner says `Live Jira data`.
5. Confirm the graph uses the seeded issue keys, not CHG-101.
6. Record an assessment. Coverage and risk update.
7. Confirm evidence matching can use the issue description, not only the summary.
8. Click **Create follow-up tasks** on the remaining gaps. Confirm tasks are created and linked.
9. Click it again. Confirm it skips the existing tasks by label.

### Rovo agent

Only if Rovo is enabled:

1. Open Rovo chat.
2. Choose **Change Impact Analyst**.
3. Ask `Assess CHG-101`.
4. Confirm the answer cites issue keys, lists the three blind spots, includes `CHG-077 -> CAPA-14`, includes the three public evidence records with source URLs and the exact Jira key and summary that matched, and ends with `Requires human review and approval.`
5. Confirm the public evidence section says `Public evidence signal only; not a causal determination or regulatory conclusion.` and marks suggested review areas as suggestions only.
6. Ask a regulatory question. Confirm it says to verify filing strategy with Regulatory Affairs.

## 3. Known limitations

- Live traversal is depth 3 and capped at 150 issues.
- Confluence enrichment and Teamwork Graph are not implemented.
- No dark theme.
- Not 21 CFR Part 11 compliant or GxP validated.
- No patient or production data. Public evidence is public openFDA data.

## 4. Failure table

| Symptom | Check |
|---|---|
| Panel not visible | `forge install list`; confirm Jira and the right site; check the **Apps** menu; refresh. |
| `Impact map unavailable` | `forge logs -e development`; read the resolver error. |
| Live mode says "not a change" | Add `kind-change` and `ctype-<type>` labels. |
| Live graph is empty | Confirm the linked issues are labelled `kind-*` and linked to the change. |
| Assessment save fails | Check `storage:app`; check the browser console; check `forge logs`. |
| Follow-up task creation fails | The user needs Create Issues permission in the project. |
| Rovo agent missing | Rovo may not be enabled. The panel does not depend on it. |
