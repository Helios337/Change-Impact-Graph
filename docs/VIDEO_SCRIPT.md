# Demo video script (target 4:30)

Record at 1280x720 or larger. Use the Jira site with the app installed. Keep the browser zoom around 100% so the panel text is readable. No third-party logos, no copyrighted music.

## 0:00 - 0:25 Problem

**On screen:** A Jira issue list or a simple title card.

**Narration:**

"In pharma change control, one supplier change can touch validation, stability, labeling, regulatory filings, training, and the batch record. Today QA rebuilds that list from memory and spreadsheets. The impact nobody assessed shows up later as a deviation or a CAPA."

## 0:25 - 1:00 Open the change

**On screen:** Open the change request. The Change Impact panel appears.

**Narration:**

"This is a supplier change for a generic Metformin ER product. The panel reads the change and its linked records, then groups them by impact category. Seven of ten required categories are covered. Risk is high. Three areas are still open."

Point at the map:

"The map is deterministic, not a force graph. Covered records are green. Linked but unassessed records are amber diamonds. A blind spot with no linked record is a dashed circle."

## 1:00 - 1:55 Blind spots and history

**On screen:** Scroll to Blind spots. Then Prior changes.

**Narration:**

"Stability and regulatory have linked records, but nobody assessed them. Labeling has no linked record at all. Those are the blind spots. The tool does not decide impact; it shows what the records do and do not contain."

Point at CHG-077:

"The last similar supplier change shares five records with this one. It ended in CAPA-14, a particle size OOS after the supplier change. That is the evidence a reviewer needs before approving this change."

## 1:55 - 2:25 Public evidence, kept separate

**On screen:** Scroll to **External evidence**.

**Narration:**

"The panel also shows public FDA signals from a checked-in snapshot. This excipient recall names microcrystalline cellulose. This metformin ER recall and this shortage notice match the product. Each one shows the record ID, the official URL, why it matched, and a confidence level. They are deliberately separate from the Jira risk score. A public recall is not proof that this change will cause the same outcome."

## 2:25 - 3:05 Record assessments

**On screen:** Click Assess on Stability. Choose Impacted. Type a rationale. Save.

**Narration:**

"I record the stability assessment with a rationale. Coverage moves from seven of ten to eight of ten, and risk drops from high to medium. The map and the blind-spot list update immediately. The assessment is stored in Forge KVS for this change."

Repeat quickly for Regulatory, or stop at one to save time.

## 3:05 - 3:50 Rovo draft and follow-ups

**On screen:** Click Copy assessment draft, paste into a scratch area briefly. Then show the Rovo agent if available.

**Narration:**

"The deterministic draft cites every issue key. It lists impacted areas, blind spots, history, public evidence with official URLs, and follow-ups. It ends with 'Requires human review and approval.'"

If Rovo is available:

"Rovo's Change Impact Analyst calls the same engine through GET actions. It can explain the gaps, cite the public evidence, and rewrite the draft, but it cannot change the facts or turn a public recall into a causal claim."

Show the follow-up task button:

"Create follow-up tasks turns the remaining gaps into linked Jira tasks. The labels deduplicate, so clicking twice does not create duplicates."

## 3:50 - 4:15 How it works and safety

**On screen:** Architecture diagram or the README architecture block.

**Narration:**

"The app is a Forge issue panel with a Node resolver. Jira links are fetched in batches as the signed-in user, capped at depth three and 150 issues. The category matrix, coverage, similarity and risk score are pure TypeScript with unit tests. Public evidence is a checked-in openFDA snapshot, so the demo never depends on an external API. Rovo is optional drafting. No external server, no external database."

Safety card:

"Decision support only. Not 21 CFR Part 11 compliant or GxP validated. Synthetic Jira demo data. Public evidence is real public FDA data, shown as a signal for review, not a causal or regulatory conclusion. A qualified human approves every assessment."

## 4:15 - 4:30 Close

**On screen:** The panel with the updated coverage.

**Narration:**

"Change Impact Graph gives QA the whole impact picture inside the Jira issue, makes the blind spots visible, and keeps the human in control. Thanks for watching."

## Recording checklist

- Demo mode first, then live mode only if the seeded project is ready.
- No console errors. Close DevTools before recording.
- No patient or production data. Public evidence names are limited to official public FDA records.
- Upload to YouTube as public, under 5:00.
- Put the link in `docs/DEVPOST.md` and the Devpost form.
