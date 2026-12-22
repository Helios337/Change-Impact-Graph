# TRACE - where each requirement lives

Every requirement in `docs/SPEC.md` section 8, mapped to the code that implements it and the evidence that proves it.
Test suites name their REQ IDs in their `describe` titles, so `grep -rn "REQ-0" tests` finds them.
Update this file when a requirement gains or moves code or tests.

| Req | Code | Evidence |
|---|---|---|
| REQ-001 Live impact graph | `src/engine/graph.ts`, `src/forge/jira.ts`, `src/forge/jiraMapping.ts`, `src/forge/analysis.ts` | `tests/graph.test.ts`, `tests/jiraMapping.test.ts`, `tests/live.test.ts` |
| REQ-002 Category matrix and coverage | `src/engine/categories.ts`, `src/engine/rules.ts` | `tests/fixture.test.ts` (matrix, 7 of 10, coverage rules) |
| REQ-003 Blind spots and silent links | `src/engine/rules.ts`, `static/ui/src/components/ImpactMap.tsx` | `tests/fixture.test.ts` (planted blind spots, silent links) |
| REQ-004 Assessments in KVS | `src/engine/assess.ts`, `src/forge/store.ts`, `src/resolvers/index.ts`, `static/ui/src/components/AssessmentForm.tsx` | `tests/assess.test.ts`, `tests/fixture.test.ts` (coverage rules), `tests/validation.test.ts` (rationale required) |
| REQ-005 Similar prior changes | `src/engine/similar.ts`, `static/ui/src/components/HistoryPanel.tsx` | `tests/fixture.test.ts` (CHG-077 and CAPA-14), `tests/live.test.ts` |
| REQ-006 Explainable risk score | `src/engine/rules.ts`, `static/ui/src/components/Risk.tsx` | `tests/fixture.test.ts` (High 51), `tests/assess.test.ts` |
| REQ-007 Public evidence lane | `src/engine/evidence.ts`, `src/forge/evidence.ts`, `static/ui/src/components/ExternalEvidencePanel.tsx` | `tests/evidence.test.ts` |
| REQ-008 Deterministic cited draft | `src/engine/draft.ts` | `tests/draft.test.ts` |
| REQ-009 Approval readiness gates | `src/engine/readiness.ts`, `src/engine/rules.ts`, `static/ui/src/components/Readiness.tsx` | `tests/readiness.test.ts`, `tests/draft.test.ts` (gates in the draft) |
| REQ-010 Portfolio page | `src/engine/portfolio.ts`, `src/forge/portfolio.ts`, `static/ui/src/views/PortfolioPage.tsx`, `manifest.yml` (`jira:globalPage`) | `tests/portfolio.test.ts`, `tests/portfolioLive.test.ts`, browser check of `?preview=1&view=portfolio` |
| REQ-011 Follow-up tasks | `src/forge/tasks.ts`, `src/resolvers/index.ts` | Manual check on a live site; no automated test yet |
| REQ-012 Safety wording | `static/ui/src/components/States.tsx` (`SafetyFooter`), `src/engine/draft.ts`, `manifest.yml` (agent prompt) | `tests/draft.test.ts` (human-review line), footer visible on both views in the browser check |
| REQ-013 Theme-aware UI | `static/ui/src/lib/host.ts` (`enableTheme`), `static/ui/src/theme.css`, `static/ui/src/styles.css` | Browser check with `?theme=dark` on both views |
| REQ-014 Live portfolio budget | `src/forge/portfolio.ts` | `tests/portfolioLive.test.ts` (cap, concurrency, error notes, demo fallback) |
| REQ-015 Rovo agent and actions | `src/actions/rovo.ts`, `src/engine/compact.ts`, `manifest.yml` (`action`, `rovo:agent`) | `tests/portfolio.test.ts` (payload under 8 KB), `tests/evidence.test.ts` (compact payload), `tests/portfolioLive.test.ts`, `tests/validation.test.ts` (project key) |
| REQ-016 Demo mode | `src/forge/demo.ts`, `src/fixtures/demoGraph.json`, `src/fixtures/demoPortfolio.json`, `demo/index.html` (static demo site) | `tests/fixture.test.ts`, `tests/portfolio.test.ts`, `tests/analysis.test.ts` (fallback reason) |
| REQ-017 Validation and UI quality | `src/forge/validation.ts`, `static/ui/src/components/Tabs.tsx` | `tests/validation.test.ts`, browser check (keyboard tabs, no console errors, no horizontal scroll at 380 px and 800 px) |
