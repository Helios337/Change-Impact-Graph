# AGENTS.md - Change Impact Graph project rules

Read `docs/SPEC.md` before any task, and `docs/TRACE.md` to see where each requirement lives.
The SPEC is the contract.
If code and SPEC disagree, stop and say which one is wrong.

`docs/archive/complaint-clock/` holds an earlier product plan that was not built.
It is history, not a contract.

## Rules

1. **No em dashes.** Use a plain hyphen.
2. **Never add an agent co-author** to a commit message.
3. **Never edit auto-generated files** or `CHANGELOG.md`.
4. **One sentence per line** when writing or substantially editing long Markdown.
5. **Prefer quality, simplicity, robustness and maintainability over development cost.**
6. **Bug fixes start with an end-to-end reproduction** as a user would hit it, not a code read.
7. **Scope discipline.** Touch only what the task asks for. New ideas go to `docs/IDEAS.md`, not into the diff.
8. **Verify, do not assume.** A task is done only with real evidence: test output, build output, runtime behaviour.
9. **Cite REQ IDs** in tests and docs. Every change maps to a requirement in `docs/SPEC.md`.
10. **Forge APIs are not guessed.** Confirm module keys, manifest properties, bridge APIs and scopes against the official Forge documentation (the Forge MCP server) before writing manifest or adapter code.

## Engineering constraints

- `src/engine` is pure TypeScript: no `@forge/*` imports, no ambient I/O. It powers the panel, the portfolio page and the Rovo actions.
- `src/forge` holds adapters (Jira REST, KVS, fixtures). `src/resolvers` and `src/actions` only validate input and delegate.
- `static/ui/src/lib/host.ts` is the only UI module that imports `@forge/bridge`.
- Every colour in the UI is a CSS variable mapped to an Atlassian design token. No raw hex in components.
- Tests come first for engine logic. `npm run check` green is the gate for every change.
- Resolvers stay lean. User-invoked Forge functions have about a 25 s budget.
- Rovo actions are GET-only and return small payloads (under 8 KB).

## Wording (non-negotiable, appears in UI, README and video)

- "Decision support only. A qualified human must review and approve every assessment."
- "Not 21 CFR Part 11 compliant or GxP validated."
- Readiness means "ready for approval review", never "approved".
- Never claim the app validates, guarantees or replaces QA or Regulatory Affairs judgement.
- Public evidence is a signal for review, never a causal or regulatory conclusion.

## Workflow

- Run `npm run check`, paste real output, then commit.
- Update `docs/TRACE.md` when a requirement gains or moves code or tests.
