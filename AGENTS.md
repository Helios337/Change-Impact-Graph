# AGENTS.md - Complaint Clock project rules

Read `docs/SPEC.md` and `docs/HANDOFF.md` before any task.
The SPEC is the contract. If code and SPEC disagree, stop and say which one is wrong.

## Rules

1. **No em dashes.** Use a plain hyphen.
2. **Never add an agent co-author** to a commit message.
3. **Never edit auto-generated files** or `CHANGELOG.md`.
4. **One sentence per line** when writing or substantially editing long Markdown.
5. **Prefer quality, simplicity, robustness and maintainability over development cost.**
6. **Bug fixes start with an end-to-end reproduction** as a user would hit it, not a code read.
7. **Scope discipline.** Touch only what the task asks for. New ideas go to `docs/IDEAS.md`, not into the diff. This is the rule that protects the deadline.
8. **Verify, do not assume.** A task is done only with real evidence: test output, build output, runtime behaviour. "Looks right" is not evidence.
9. **Cite REQ IDs** in commits, tests and docs. Every change maps to a requirement.
10. **Forge APIs are not guessed.** Confirm module keys, scopes, KVS, scheduled trigger and LLM availability against official Forge documentation before writing manifest or adapter code. If the docs cannot be reached, say so and do not invent the API.

## Engineering constraints

- `src/engine` is pure TypeScript: no `@forge/*` imports, no `Date.now()`, no ambient I/O.
- Every engine function that depends on "now" takes an injected `asOf` ISO date string.
- Tests come first for engine logic. `npm test` green is the gate for every milestone.
- Resolvers stay lean. User-invoked Forge functions have about a 25 s budget.
- Rovo actions are GET-only and return small payloads.

## Wording (non-negotiable, appears in UI, README and video)

- "Decision support - requires human review and approval."
- "Synthetic demo data. Not validated for GxP or 21 CFR Part 11."
- Never write "compliant", "validated", "guarantees" or "replaces Regulatory Affairs".
- Advisories are options to consider with Regulatory Affairs, never instructions.

## Workflow

- One milestone per task. Run the tests, paste real output, commit (`git add -A && git commit -m "M3: ..."`).
- Update `docs/TRACE.md` at the end of every milestone.
- If a checkpoint is missed, cut from the list in HANDOFF Part 9. Do not crunch.
