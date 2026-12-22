# Demo video script (target 4:45)

Record at 1280x720 or larger.
Use the Jira site with the app installed.
Keep the browser zoom around 100% so the panel text is readable.
No third-party logos, no copyrighted music.

## 0:00 - 0:20 Problem

**On screen:** A Jira issue list or a simple title card.

**Narration:**

"In pharma change control, one supplier change can touch validation, stability, labeling, regulatory filings, training and the batch record.
Today QA rebuilds that list from memory and spreadsheets.
The impact nobody assessed shows up later as a deviation or a CAPA."

## 0:20 - 0:55 Open the change and its readiness

**On screen:** Open the change request. The Change Impact panel appears. Hold on the readiness verdict.

**Narration:**

"This is a supplier change for a generic Metformin ER product.
The first thing the panel answers is the question QA actually asks: is this ready for approval review?
Not yet. One of five gates passes.
Two blockers: three required areas have no assessment, and two linked records nobody looked at.
Two warnings: an open deviation on the supplier, and a similar change that ended in a CAPA.
Every gate names the exact records, so the reviewer knows what to do next."

## 0:55 - 1:35 Map and blind spots

**On screen:** The Impact map tab: the three blind spots at the top, then the assessed areas.

**Narration:**

"Below it, the change and its linked records, grouped by impact category.
Seven of ten required categories are covered. Risk is high, score 51, and the formula is published.
The map puts what is missing first, and says why each area is required.
Assessed areas have a green check. A warning triangle means a record is linked but nobody assessed it. A dashed circle means there is no record at all.
Stability and regulatory have linked records, but nobody assessed them. Labeling has no linked record at all.
The tool does not decide impact; it shows what the records do and do not contain."

## 1:35 - 2:00 History and public evidence

**On screen:** History tab, point at CHG-077. Then the Evidence tab.

**Narration:**

"The last similar supplier change shares five records with this one. It ended in CAPA-14, a particle size OOS.
The Evidence tab shows public FDA signals from a checked-in snapshot: an excipient recall for microcrystalline cellulose, and a recall and a shortage notice for metformin ER.
Each shows the record, the official URL and why it matched.
They are deliberately separate from the risk score. A public recall is a signal for review, not proof."

## 2:00 - 2:30 Record an assessment

**On screen:** Click Assess on Stability. The form opens in the map. Choose Impacted. Type a rationale. Save.

**Narration:**

"I record the stability assessment with a rationale.
Coverage moves to eight of ten, risk drops to medium, and the readiness gates update at once: STB-3 is no longer listed.
The assessment is stored in Forge storage for this change."

## 2:30 - 3:30 The portfolio

**On screen:** Click Portfolio at the top of the panel. The portfolio page opens. Click the Not ready filter, then All. Move through the queue, the heatmap, then collisions.

**Narration:**

"One change is half the picture. A QA manager owns all of them.
The portfolio page lives under Apps in the Jira sidebar.
Six open changes: three not ready, one needs attention, two ready for review.
The approval queue puts the blocked ones first, then sorts by risk.
The heatmap shows every change against every impact category. Every cell carries an icon and a label, not just a colour.
And this is the part no spreadsheet shows: collisions.
The batch record BR-2 is being changed by three open changes at the same time. Six more records are shared by two.
Those changes should be assessed together, or one approval quietly invalidates another.
Systemic gaps show which areas are missing across changes. Here, training and regulatory, twice each. That is a process problem, not a one-off."

## 3:30 - 4:05 Rovo and follow-ups

**On screen:** Rovo chat with the Change Impact Analyst. Then back to the panel and the follow-up button.

**Narration:**

"Rovo's Change Impact Analyst calls the same engine through four GET actions.
Ask whether CHG-101 is ready and it leads with the readiness verdict and a cited draft.
Ask which open changes are blocked and what collides, and it answers from the portfolio.
It cannot change the facts, cannot mark anything as not impacted, and ends with 'Requires human review and approval.'
Back in the panel, one click turns the remaining gaps into linked Jira tasks, deduplicated by label."

## 4:05 - 4:30 How it works and safety

**On screen:** The README architecture block, then switch Jira to dark mode for a second.

**Narration:**

"It is a Forge app: an issue panel and a global page from one Custom UI bundle, five Node functions and a Rovo agent.
Jira links are fetched in batches as the signed-in user. Coverage, risk, readiness and the portfolio are pure TypeScript with 75 tests.
It uses Atlassian design tokens, so it follows Jira's dark mode.
No external server, no external database."

Safety card:

"Decision support only. Not 21 CFR Part 11 compliant or GxP validated. Synthetic Jira demo data.
A qualified human must review and approve every assessment."

## 4:30 - 4:45 Close

**On screen:** The portfolio page.

**Narration:**

"Change Impact Graph shows QA what each change touches, whether it is ready for approval review, and where changes collide, all inside Jira, with the human in control.
Thanks for watching."

## Recording checklist

- Demo mode first, then live mode only if the seeded project is ready.
- No console errors. Close DevTools before recording.
- No patient or production data. Public evidence names are limited to official public FDA records.
- Upload to YouTube as public, under 5:00.
- Put the link in `docs/DEVPOST.md` and the Devpost form.
