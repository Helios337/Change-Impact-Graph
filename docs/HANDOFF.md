# HANDOFF.md - Complaint Clock (Codegeist 2026)

## Part 1 - Situation (read first)

- **Hackathon:** Codegeist 2026 (Atlassian, on Devpost). Category: **Apps for Specialized Industries**. Primary bonus target: **Rovo agents**.
- **Deadline:** **Dec 22, 2026, 12:00 pm PST** (about 01:30 am IST, Dec 23). Treat **T0 = the moment you start**; set an **internal freeze at T0 + 20-22 h** and submit before it. Do not plan to use the last hour.
- **Requirements:** A Forge app (manifest + at least one module) that integrates with Jira / Confluence / JSM / Bitbucket / Teamwork Graph / Rovo; installation link for judges; setup instructions; **public YouTube demo under 5 minutes**; text description; category and bonus selections.
- **Judging (20% each):** Technological implementation (real, non-trivial, not a hardcoded demo path), Design (complete product), Potential impact, Innovation, Presentation.
- **Team:** two developers (Python/React/LLM background, new to Forge) so we use **TypeScript in Forge** and **UI Kit** to avoid bundler/stack risk.
- **Tooling:** opencode with a DeepSeek model plus the **Forge MCP server** for authoritative Forge docs.

## Part 2 - Research digest (what exists, what we learned)

**Regulatory core (verified in sources):**

- US MDR: manufacturers report within **30 calendar days** of awareness; **5 work days** when remedial action is needed (21 CFR 803.50, 803.53); **supplemental** within 30 days of new information (803.56); correction/removal reports within 10 working days (806.10). A work day is Mon-Fri excluding federal holidays; Part 803 has no weekend roll-forward. *(seal.run/learn/mdr-reporting)*
- The deadline runs from **awareness**, not from the end of the investigation, so reports can be due long before supplier investigations close. *(botminds.ai medical-device complaint handling process)*
- Awareness is when *any employee* becomes aware; logging a complaint days later does not move the date. *(seal.run/learn/mdr-reporting worked example)*
- EU MDR Art. 87: **15 days** (serious incident), **10 days** (death or unanticipated serious deterioration), **2 days** (serious public health threat); **preliminary incomplete report** allowed (Art. 87(6)). *(legislation.gov.uk EU 2017/745; IGJ; SUKL)*

**Existing solutions and what they do:**

| Product | What it is | Takeaway |
|---|---|---|
| Tata Elxsi **ComplaintIQ**, TCS agentic complaints blueprint | Enterprise AI-native platforms: multichannel intake, dedupe, triage, MDR flagging, form drafting, human approval on high-risk steps | Validates the problem and the "AI proposes, human approves" pattern. Heavy, closed, outside Jira. |
| **Seal** records, **Veeva QuickVault** | Structured complaint/MDR triage records and eQMS; decision tree, 5/30-day clock, alerts at fixed days | Clocks and decision trees are table stakes. Not Jira-native. |
| **TrackWise** (legacy QMS) | Common incumbent in complaint teams | Heavy, expensive; small teams struggle. |
| Atlassian Marketplace: **SaMD Complaint Risk Assessment** (ISO 14971 triage, tiny install base), **Quality Events for Jira**, **Clearlane CAPA** (Forge, "runs on Atlassian"), **MedTech Compliance Tracker**, plus Clearlane's incident-deadline-clock apps for other regimes | Risk scoring, CAPA, quality events and compliance sub-tasks exist; clocks exist for cyber/privacy deadlines | We found **no Marketplace app doing MDR/vigilance reportability + awareness-based clocks** *(not exhaustively verified; say "we found none" in the pitch, not "none exist")*. |
| Atlassian Community threads | Teams ask how to run medical-device complaints in Jira and say traceability and strict regulatory requirements are the pain | Real demand, DIY solutions. |

**Platform facts that shape the build:**

- Scheduled triggers: min interval 5 min, up to 5 per app; scheduled/async functions can run up to 900 s; user-invoked functions about 25 s; actions/web triggers about 55 s. *(developer.atlassian.com limits pages)*
- **Forge MCP Server** is GA, remote, no auth, exposes guides (`forge-development-guide`, `forge-modules-list`, `forge-app-manifest-guide`, `forge-ui-kit-developer-guide`) and `search-forge-docs`. *(developer.atlassian.com/platform/forge/ai-development-toolkit/forge-mcp/)*
- Rovo needs paid plans; Rovo agent actions should be GET-only for reliability; keep payloads small.
- Jira Cloud is not natively Part 11 compliant so we never claim validation.

## Part 3 - Gaps found, solutions we invent

| # | Gap in current tools | Our solution (SPEC ref) | Why it wins points |
|---|---|---|---|
| G1 | Teams start the clock when the complaint is *logged*, not when anyone *became aware* | **Awareness Archaeologist**: scans issue/comments for earlier awareness evidence and proposes a date with quoted proof (REQ-004) | Novel, concrete, memorable demo moment |
| G2 | Triage AI is either a checklist or an opaque decision | **Evidence-linked facts + deterministic rule engine with rule trace**; LLM only extracts and quotes; humans confirm (REQ-005/006) | Technical depth, trust, not a wrapper |
| G3 | Clocks are tied to investigation due dates | **Clocks from awareness, started provisionally at intake** with the most conservative rule; replaced once determined (REQ-007) | Matches regulation reality |
| G4 | "File when investigation completes" thinking | **Gap-to-file readiness + critical-path advisor** with options (file initial and supplement) (REQ-008/009) | Directly prevents breaches |
| G5 | One jurisdiction at a time | **Rule packs** for FDA and EU running side by side; clocks per jurisdiction (REQ-006/007) | Extensible, shows architecture |
| G6 | Individual complaints reviewed in isolation | **Cluster detector** (same model + lot/failure mode, 90 days) prompting remedial-action review (REQ-011) | Patient-safety angle |
| G7 | Silent clocks | **Escalation automation** + labels so Jira dashboards/JQL work; **Rovo agent** answers "what's due and what's blocking?" (REQ-012/015) | Hits Rovo bonus, real workflow value |
| G8 | Audit trail trust | **Tamper-evident hash-chained audit log** with Verify (REQ-013) | Impressive, cheap, honest about limits |
| G9 | Demo/judge friction | **Demo mode + time travel** so any judge sees live clocks on an empty site (REQ-016) | Presentation + ease of judging |

**Positioning line:** *"Regulatory clocks for medical-device complaints, inside Jira - counted from when you actually became aware."*

## Part 4 - Product summary (details in SPEC)

- **Panel on any Jira issue:** Start complaint record -> intake -> awareness (with Archaeologist) -> facts (suggested + confirmed) -> determination with rule trace -> clocks with urgency -> readiness -> record + audit.
- **Board page:** mission control of all complaints sorted by urgency.
- **Background job:** hourly escalation comments/labels.
- **Rovo agent:** "Complaint Clock Analyst" with four GET actions.
- **Demo mode:** 12 synthetic complaints; time travel control.
- **Safety:** decision support only; human approval; synthetic data; no compliance claims.

## Part 5 - Architecture and decisions (ADR-lite)

```text
Jira issue panel (UI Kit) ---+                       +- Jira REST (issue, comments, changelog, labels, JQL)
Board global page (UI Kit) --+- resolvers - services +- Forge KVS (records, audit)
Rovo agent -- actions (GET) -+        |              +- (optional) Forge LLM for fact suggestions
Scheduled trigger (hourly) ----------+
                      |
              src/engine  (pure TS: dates, holidays, clocks, packs, decision, awareness, cluster, readiness, audit, escalation)
```

| Decision | Choice | Reason / fallback |
|---|---|---|
| Language/runtime | TypeScript on Forge Node runtime | Forge functions are Node; avoids external hosting |
| UI | **UI Kit** | Fast, native look, no bundler risk. Fallback: none needed; Custom UI only for the board if time remains (cut-list) |
| Storage | Forge KVS | No external DB; verify API via MCP |
| Business logic | Pure TS engine, no Forge imports | Testable in seconds; reviewers can read it |
| AI | Rule extractor always on; LLM extractor optional with quote validation | Works on any judge site |
| Rovo | Agent + GET actions | Rovo bonus; reliability |
| Escalation | Scheduled trigger + idempotent level tracking | Native Jira feel |
| Time | Inject `asOf` everywhere | Enables time travel and deterministic tests |
| Teamwork Graph / MCP module | **Not used** | Out of scope for time; protects delivery |

## Part 6 - Spec-driven workflow (how we stay honest)

1. **SPEC is the contract.** Every task cites REQ IDs. Acceptance criteria become tests or manual checks.
2. **Tests are the gate for the engine** (SPEC section 11 golden cases). The engine is done when `npm test` is green.
3. **Vertical slices.** Each milestone ends with something visible in Jira.
4. **Traceability table:** keep `docs/TRACE.md` mapping REQ -> files -> tests -> manual check. The agent updates it at the end of each milestone.
5. **Cut list is pre-agreed** (Part 9). If behind schedule at a checkpoint, cut, don't crunch.
6. **Definition of done (project):** installs from the link on a *clean* second site; demo mode works with zero setup; all M-priority REQs pass; video recorded; Devpost submitted and verified logged-out.

## Part 7 - opencode + DeepSeek setup

1. Install opencode (follow https://opencode.ai docs), `cd` into the repo, run `opencode`.
2. Connect your DeepSeek provider with `/connect` (API key) and choose the model with `/models`. **[VERIFY exact model names in the provider list.]** Practical advice: use the faster chat model for UI/boilerplate and a reasoning model for engine/test design if you have both; if the reasoning model misbehaves in tool loops, stay on the chat model.
3. Create `opencode.json` at the repo root to attach the Forge MCP server. **Copy the exact remote URL and client config from** https://developer.atlassian.com/platform/forge/ai-development-toolkit/forge-mcp/ (do not guess it):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "forge": { "type": "remote", "url": "<PASTE URL FROM THE FORGE MCP DOCS PAGE>", "enabled": true }
  }
}
```

4. Confirm the tools are visible (ask: "List the Forge MCP tools available"). In prompts, **explicitly tell the model to use them**; Atlassian's own guidance says agents should be told to use the Forge tools.
5. Use opencode's **plan** mode for read/think steps and **build** mode for edits. Run `/init` only if it won't overwrite `AGENTS.md` (we supply our own).
6. **DeepSeek-specific tips:** keep each prompt to one milestone; paste only the relevant SPEC sections if the model drifts; ask it to restate acceptance criteria before coding; make it run the tests and paste real output; if it invents an API, say "Check the Forge MCP docs" and re-ask.
7. Commit after every green step (`git add -A && git commit -m "M3: ..."`). This is your undo button.

## Part 8 - Milestone prompt pack (paste one at a time)

> Time budget assumes two developers in parallel. Dev A = engine/backend/Rovo. Dev B = UI/fixtures/demo/submission. Both can run opencode in separate branches/worktrees; merge at the end of each milestone.

### M0 - Project setup (target about 1.5 h) - Both

```text
Read AGENTS.md, docs/SPEC.md and docs/HANDOFF.md. Use the Forge MCP tools.
Goal: create the Forge app skeleton and prove deploy+install works.
1) Tell me the exact commands to install/login to the Forge CLI and create an app (confirm current CLI and template names via MCP).
2) Propose the manifest with: a jira:issuePanel (UI Kit), a jira:globalPage (UI Kit), a function resolver, a scheduledTrigger (hourly), and placeholders for a rovo:agent and actions. Confirm every module key and the permissions/scopes via forge-app-manifest-guide.
3) Set up TypeScript strict, Vitest, the src/engine, src/forge, src/ui, src/fixtures, tests folders, and npm scripts (test, typecheck, lint).
4) Create a hello-world panel that renders "Complaint Clock" and the safety footer.
Finish by listing what I must run (forge deploy, forge install, forge lint, npm test) and what I should see. Freeze the scope list in a note at the top of docs/IDEAS.md.
```

Exit check: panel visible on a Jira issue; install link generated (see Part 10); **test on a clean second site later**.

### M1 - Pure engine part 1: dates, holidays, clocks, packs (about 2.5 h) - Dev A

```text
Implement REQ-006 (rules part), REQ-007 and the date logic in SPEC section 4.1-4.3, 4.6 as pure TypeScript in src/engine with NO Forge imports.
Files: types.ts, dates.ts, holidays.ts, clocks.ts, packs/usFda.ts, packs/euMdr.ts, escalation.ts (urgency levels only).
Write the Vitest tests FIRST from SPEC section 11 cases G-01..G-08, U-01. Holidays must be generated by rule for 2026-2028 (observed-date logic Sat->Fri, Sun->Mon).
Rules: injectable asOf; no Date.now(); ISO date strings; return rule traces.
Run npm test and typecheck and show me the real output. Do not touch UI or Forge code.
```

### M2 - UI shell with fixtures (about 3 h, parallel) - Dev B

```text
Using the Forge MCP tools (forge-ui-kit-developer-guide), build the UI Kit shell for REQ-010, REQ-017 and the panel layout in SPEC section 8 using STATIC fixture data from src/fixtures (do not call backend yet).
Create a fixture generator producing the 12 demo complaints in SPEC section 9 with dates relative to an asOf parameter.
Panel tabs: Clocks, Facts, Awareness, Readiness, Record. Board page: summary tiles + table sorted by urgency. Include loading/empty/error states and the safety footer. Urgency must show text labels, not color only.
Keep components small and typed. Show me how to run it and what to expect. No new scopes.
```

### M3 - Engine part 2: decision, awareness, cluster, readiness, audit (about 3 h) - Dev A

```text
Implement REQ-004 (engine part), REQ-006 (decision), REQ-008 (engine part), REQ-011 (engine part), REQ-013 as pure TS in src/engine: decision.ts, awareness.ts, cluster.ts, readiness.ts, audit.ts.
Tests first from SPEC section 11: G-09..G-12, A-01..A-03, C-01, H-01.
Awareness: extract dates from text (use a small, MIT-licensed date parser or hand-written regexes; ambiguous numeric dates must be returned as ambiguous with both readings). Candidates sorted earliest-first with quote and ref; ignore dates later than the issue's created date.
Audit: SHA-256 hash chain; use a pure-JS or Web Crypto implementation that works in the Forge runtime (confirm via MCP); canonical JSON ordering must be deterministic.
Run all tests and show real output.
```

### M4 - Persistence + resolvers + Jira integration (about 3 h) - Dev A

```text
Implement REQ-001, REQ-002, REQ-003, REQ-005 (storage and rule-based suggestions), REQ-009 and the resolver contracts in SPEC section 7.2.
- src/forge/store.ts: KVS wrapper (confirm the KVS API and size limits via MCP). Keys: complaint:<issueKey>, audit:<issueKey>. Every mutation appends an audit event.
- src/forge/jira.ts: fetch issue (created, summary, description, labels), comments (created, author, body as plain text from ADF), changelog (if cheap), add label, add comment.
- resolvers.ts: all contracts returning {ok,data|error}. Use the engine for everything computational.
- Awareness candidates come from engine/awareness.ts using the issue and comments.
Keep resolvers lean (25 s limit). Do not add scopes beyond SPEC section 7.3. Show me how to test each resolver manually and what output to expect.
```

### M5 - Wire UI to backend (about 3 h) - Dev B (+ Dev A support)

```text
Replace fixture calls in the UI with resolver calls (invoke). Implement: Start complaint record, intake form, awareness candidates with "Use this date" + required reason, facts with suggestion chips and Confirm, Run determination (with expandable rule trace), clocks view with urgency + progress, Mark filed, New info, readiness checklist + ETA advisory, Record tab (audit integrity badge + Verify).
Keep Demo mode: if no real complaints exist, the board and panel can show fixture data with a visible "Demo data" banner.
Add the time-travel control (today / +5 / +10 / +20 days) that sets asOf for display and for "Run escalation now".
Acceptance: REQ-001..009, REQ-016 (UI part), REQ-017. Show what I should click and see.
```

### M6 - Board, clusters, escalation job (about 2.5 h) - Dev A

```text
Implement REQ-010 (backend), REQ-011 (backend), REQ-012.
- getBoard: one JQL query for label cc-complaint, then batched KVS reads; compute worst urgency per complaint; cluster badges via engine/cluster.ts.
- scheduled.ts: hourly trigger that recomputes urgency and, once per level change, posts a Jira comment (asApp) and updates labels cc-watch/cc-warning/cc-critical/cc-breached. Track lastEscalationLevel per clock for idempotency. Expose runEscalationNow(asOf) for the demo.
Test E-01 (idempotency) in the engine. Confirm scheduled trigger syntax/limits via MCP. Show how to run the job manually and what comments/labels appear.
```

### M7 - Rovo agent + actions + record export (about 3 h) - Dev A

```text
Implement REQ-015 and REQ-014.
Using forge-modules-list and the manifest guide, add a rovo:agent "Complaint Clock Analyst" and four GET-verb Rovo actions per SPEC section 7.4. Use the prompt in SPEC section 10 and refine it. Keep action responses small. Actions must read from the same services as the UI and must work in demo mode.
Also implement exportRecord (Markdown) and postRecordComment.
Give me the exact test conversations to run in Rovo chat and the expected answers on demo data. Do not add write actions.
```

### M8 - Optional LLM fact suggestions (about 1.5 h) - Dev A (skip if behind)

```text
Check via MCP whether the Forge LLM module is available and how it is declared. If available, implement llm.ts: the extractor prompts for the SPEC section 4.4 facts and MUST return JSON with a verbatim quote for each value; reject any value whose quote is not a substring of the source. If unavailable or erroring, fall back silently to the rule extractor. The decision engine must never consume unconfirmed facts. Add tests for the quote validator.
```

### M9 - Polish, demo data, hardening (about 3 h) - Both

```text
Polish pass against SPEC section 8 and REQ-017: copy clarity, empty states with next-step hints, no console errors, keyboard focus, consistent urgency semantics, performance checks (SPEC section 6). Verify demo dataset states match SPEC section 9 exactly. Add docs/TRACE.md mapping REQ -> files -> tests -> manual checks. Run npm test, typecheck, forge lint. Report real output and list anything that deviates from SPEC.
```

### M10 - Submission pack (about 3 h) - Dev B (Dev A bug-bashes)

```text
Create docs/JUDGES.md (zero-setup path via Demo mode; live path via creating an issue and clicking Start complaint record; how to invoke the Rovo agent; known limitations), README.md (architecture, modules used, scopes and why, data stored, limitations, licenses), and the Devpost description text following HANDOFF Part 10. Do not include real company names or trademarks.
```

## Part 9 - Risk register and cut list

| Risk | Likelihood | Mitigation |
|---|---|---|
| Forge/Rovo syntax unknown to the model | High | Always use Forge MCP; paste docs when unavailable |
| DeepSeek drift/hallucination in long context | Medium | One milestone per prompt; tests as gate; commit often |
| Rovo not available on judges' site | Medium | Everything works without Rovo; agent is additive |
| LLM unavailable | Medium | Rule extractor is primary |
| Regulatory logic errors | Medium | Golden tests; wording "decision support"; cite rule text; RA confirmation |
| KVS limits/format surprises | Medium | Verify early in M4; segment audit log |
| Scope creep | High | AGENTS rule 7; IDEAS.md |
| Time | High | Checkpoints below |

**Checkpoints (relative to T0):** T0+4 h: engine part 1 green + UI shell visible. T0+8 h: decision/awareness engine green; resolvers started. T0+12 h: end-to-end flow works for one complaint. T0+16 h: board + escalation. T0+19 h: Rovo agent working. **T0+20-22 h: freeze, record video, submit.**

**Cut order (first to cut):** M8 (LLM) -> readiness ETA advisor polish -> cluster banner (keep badge) -> `US_806_10_WORKDAY` clock -> record export-as-comment (keep Copy Markdown) -> board filters. **Never cut:** engine + golden tests, awareness archaeologist, determination with rule trace, clocks/urgency, board, demo mode + time travel, Rovo agent (basic list/explain), judge instructions, video.

**If you start with under about 20 hours left (Lean path):** do M0, M1, M3 (decision + awareness only), M4, M5, M7 (two actions: `get-complaint-clock`, `list-clocks-at-risk`), M9 (light), M10. Skip M6 escalation job (keep "Run escalation now" simulated if cheap), M8, clusters.

## Part 10 - Submission pack

### 10.1 Installation link

Create it early (right after M0) via Atlassian's "start sharing your app" flow (https://developer.atlassian.com/platform/forge/distribute-your-apps/). **Test on a second, clean Jira site.** Re-test after your last deploy; re-deploys can change install behavior, especially if scopes changed.

### 10.2 Judge instructions skeleton (`docs/JUDGES.md`)

1. Prerequisites: a Jira Cloud site (Rovo optional, needed only for the agent).
2. Install via link; open any Jira issue -> the **Complaint Clock** panel.
3. **Path A (zero setup):** toggle **Demo mode**; open the board; open complaint D-08 to see the Awareness Archaeologist; use **Simulate date** to watch D-04 escalate.
4. **Path B (live):** create an issue, click **Start complaint record**, enter intake, set awareness, confirm facts, run determination.
5. **Rovo:** open Rovo chat, choose "Complaint Clock Analyst", ask: "What's due in the next 7 days and what's blocking filing?"
6. Limitations (decision support, synthetic data, FDA + EU only, no submission).

### 10.3 Devpost text skeleton

- **Inspiration:** a late report can mean regulator action, and the clock starts when *anyone* becomes aware.
- **What it does:** (bullets from Part 4).
- **How we built it:** Forge + UI Kit + KVS + scheduled trigger + Rovo agent; deterministic rule engine with rule traces; evidence-linked fact suggestions; hash-chained audit.
- **Challenges:** encoding regulation as testable rules; keeping AI out of the decision.
- **Accomplishments:** golden-tested clock engine (including federal holidays), Awareness Archaeologist, zero-setup demo with time travel.
- **What we learned / What's next:** more jurisdictions, EUDAMED/eMDR export, Teamwork Graph links to risk files and CAPA.
- **Category:** Apps for Specialized Industries. **Bonus:** Best Agents (Rovo).
- **Main technology requirement:** Forge app using Jira (issue panel, global page, scheduled trigger) and Rovo agent actions.

### 10.4 Demo video script (aim 4:15; hard limit 5:00; public on YouTube; no trademarks or copyrighted music)

- 0:00-0:25 Hook: "The clock started the day your field rep heard about it, not the day you logged it."
- 0:25-1:10 Board in mission-control view; tiles; sorted urgency.
- 1:10-2:10 Open D-08: Awareness Archaeologist finds the earlier date with quote; accept with reason; clocks tighten.
- 2:10-2:55 Facts -> confirm -> determination with rule trace; show provisional vs confirmed clocks.
- 2:55-3:25 Cluster banner (CardioLine lot); readiness gap + investigation-ETA advisory.
- 3:25-3:55 Time travel: escalation comment and label appear; audit verify badge.
- 3:55-4:15 Rovo: "What's due this week and what's blocking filing?"
- 4:15-4:30 Close: decision support, human approval, who it's for, what's next.

### 10.5 Final checklist

- [ ] Installs from the link on a clean site, Demo mode works with no setup
- [ ] All M-priority REQs verified (TRACE.md)
- [ ] `npm test`, typecheck, `forge lint` green; last deploy done
- [ ] JUDGES.md and README final
- [ ] Video uploaded **public**, under 5:00, link works logged-out
- [ ] Devpost submission complete: description, category, bonus, install link, video, instructions
- [ ] Submitted at least about 2 hours before the deadline (aim for the internal freeze)

## Part 11 - Safety and wording rules (use in UI, README, video)

- "Decision support - requires human review and approval."
- "Synthetic demo data. Not validated for GxP or 21 CFR Part 11."
- Never say "compliant", "validated", "guarantees", or "replaces Regulatory Affairs".
- Phrase advisories as **options to consider with Regulatory Affairs**, never as instructions.
- Regulatory citations in rule packs are reference aids; the legal text governs.

## Part 12 - Sources used in research

- Seal MDR reporting guide: https://seal.run/learn/mdr-reporting - Seal complaint/MDR triage record: https://seal.run/records/complaint-mdr-reportability-triage-record
- Botminds complaint handling process: https://www.botminds.ai/solutions/health-hazard-evaluation/medical-device-complaint-handling-process
- Veeva QuickVault MDR overview: https://quickvault.veeva.com/?p=9572
- Tata Elxsi ComplaintIQ: https://www.tataelxsi.com/platforms/complaintiq-ai-complaint-management-platform - TCS agentic complaints: https://www.tcs.com/insights/blogs/agentic-ai-disruption-medtech-transforming-complaints-management
- EU MDR Article 87 (legislation.gov.uk), IGJ reporting guidance (english.igj.nl), SUKL serious incident reporting (sukl.gov.cz)
- Atlassian Marketplace: SaMD Complaint Risk Assessment, Quality Events for Jira, Clearlane CAPA, MedTech Compliance Tracker
- Atlassian Community: "Does anyone use JIRA for medical device Complaint Management?"
- Forge docs: scheduled trigger, invocation limits, Forge MCP Server, Forge AI Plugin (developer.atlassian.com/platform/forge/)
- Codegeist 2026 Devpost page and rules (codegeist2026.devpost.com)
