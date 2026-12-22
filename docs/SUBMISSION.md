# Submission checklist

Deadline: **Dec 22, 2026, 12:00 pm PST**. Internal freeze: 12 hours earlier.

## Devpost fields

- **Project name:** Change Impact Graph
- **Category:** Apps for Specialized Industries (healthcare, pharma, life sciences)
- **Bonus:** Best Agents (Rovo)
- **Short description:** Open a Jira change request and see every record it could touch, which required impact areas nobody assessed, and whether it is ready for approval review; then see every open change on one portfolio page, blocked first, with the records they collide on.
- **Installation link:** in `docs/JUDGES.md` and `docs/DEVPOST.md`.
- **Video:** public YouTube link, under 5:00. Use `docs/VIDEO_SCRIPT.md`.
- **Source:** repository link, if public.
- **Technology requirement:** Forge app with a `jira:issuePanel` and a `jira:globalPage`, Forge functions, Jira REST, Forge KVS, and a `rovo:agent` with four GET actions.
- **Built during the submission period:** yes, this repository was created for Codegeist 2026.

Use `docs/DEVPOST.md` as the long description. It covers the problem, user, solution, Forge usage, rule-based vs AI, safety, category and bonus.

## Before submitting

- [ ] `npm run status` is all green.
- [ ] `npm run check` passes: typecheck, 75 tests and the UI build.
- [ ] `forge lint` is clean.
- [ ] Development deploy is current.
- [ ] Production deploy is current.
- [ ] Install link works in a logged-out browser.
- [ ] Install link works on a second clean Jira site.
- [ ] Panel appears on an issue in the clean site without setup.
- [ ] Demo assessment save works in the clean site, and the readiness verdict updates.
- [ ] **Apps > Change Impact Portfolio** opens and shows the demo portfolio.
- [ ] Panel and portfolio look right in Jira dark mode.
- [ ] Rovo agent appears if the clean site has Rovo.
- [ ] `docs/JUDGES.md` matches the real UI and link.
- [ ] Video is public, under 5:00, no third-party logos or copyrighted music.
- [ ] Devpost description has no real patient or production data; public evidence is limited to public FDA records.
- [ ] Submission opened in a logged-out browser and checked.

## Known limitations to state honestly

- Decision support only. Not 21 CFR Part 11 compliant or GxP validated.
- Synthetic Jira demo data; public evidence is a curated openFDA snapshot of public records.
- The required-category matrix is a configurable heuristic, not regulatory advice.
- Live traversal is depth 3 and capped at 150 issues.
- Public evidence is a checked-in openFDA snapshot retrieved 2026-12-21, not a live feed. It is a review prompt, not a causal or regulatory conclusion.
- Confluence enrichment and Teamwork Graph are not implemented.
- The live portfolio analyses up to 20 open changes.
- The app is a Jira app, not a full eQMS or e-signature product.

## If the install link expires

Regenerate it in the Developer Console:

1. `forge console`
2. Distribution -> Edit -> Sharing -> Jira -> Save.
3. Copy the new installation link.
4. Replace it in `docs/JUDGES.md` and `docs/DEVPOST.md`.

## After submitting

- Save a copy of the submission text and the video URL in `docs/`.
- Keep the production deployment and the install link unchanged until judging ends.
