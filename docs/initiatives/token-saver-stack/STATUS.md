# Initiative: Token-Saver Stack & All-In Installer

Slug: token-saver-stack · Track: without-scenario · Codemap: without-codemap · Started: 2026-12-28 · Last updated: 2026-12-28

## Stage status

| # | Stage | File | Status | Approved on |
|---|---|---|---|---|
| 1–2 | Intent + idea | 00-idea-refine.md | approved | 2026-12-28 |
| 3 | Spec | 01-spec.md | approved | 2026-12-28 |
| 4 | Constraints | 02-constraints.md | approved | 2026-12-28 |
| 5 | Test scenario | 03-test-scenario.md | not applicable (without-scenario track) | — |
| 6 | Plan | 04-plan.md | approved | 2026-12-28 |

Status values: `not started` · `in progress` · `awaiting approval` · `approved` · `needs re-check` · `skipped (reason)` · `not applicable (without-scenario track)`

## Decisions (append-only)

| Date | Decision | Why | Stage |
|---|---|---|---|
| 2026-12-28 | Track: `without-scenario` | Installer script + skill docs/routing verified via dry-run, lint/validate, and script checks | 0 |
| 2026-12-28 | Codemap: `without-codemap` | Target repo (`agentic-coding-skills`) is small and does not need a visual codemap | 0 |
| 2026-12-28 | Target all major agents (Antigravity, Claude Code, Codex, Cursor, Gemini CLI) across Windows/macOS/Linux | Public + personal usability with modular best-effort installer | 1 |
| 2026-12-28 | Modular best-effort installer (`install.sh` + `install.ps1`) + Antigravity MCP config helper using official npm `context-mode` | Avoids bundling Elastic-2.0 source code or hardcoding local machine paths while supporting Antigravity cleanly | 1 |
| 2026-12-28 | Direction A: Unified Node.js 18+ core (`scripts/install.mjs`) + thin wrappers (`install.sh` & `install.ps1`) + skill-level Token-Saver Routing | Zero Bash/PowerShell drift, safe atomic JSON patching, unit-testable with `node --test` | 2 |

## Open questions
- None blocking Stage 2.

## Next step
Verified — ready for the user's release decision (commit/push per user policy).

## Build progress

Commit policy: user commits
Current task: complete

| Task | Title | Tier | Status | Review | Notes |
|---|---|---|---|---|---|
| 1 | Build `scripts/lib/antigravity-mcp.mjs` + tests | 2a | done | Tier 2a cycle 1 F1–F4 fixed, 8/8 tests green | lstat symlink guard + atomic write |
| 2 | Build `scripts/lib/installer.mjs` + tests | 2a | done | Tier 2a cycle 1 F1–F6 fixed, 14/14 tests green | overlap/symlink/file guards + --all fix |
| 3 | Build `scripts/install.mjs` CLI orchestrator | 1 | done | Tier 1 checks + 17/17 tests + --dry-run green | best-effort stack + summary table |
| 4 | Add `install.sh`, `install.ps1`, `package.json` scripts | 1 | done | PS1 parser + `-All -DryRun`, `bash -n`, `npm test` 17/17 | zero deps preserved |
| 5 | Add Token-Saver Tool Routing to skills | 0 | done | `npm run validate` 0/0, all `SKILL.md` ≤ 368 lines | agent-neutral fallback |
| 6 | Update `README.md`, `README.id.md`, `NOTICE.md` | 0 | done | README link check + `npm run validate` 0/0 | all-in installer + upstream attribution |
| 7 | Run full verification gates & S1–S10 traceability | 0 | done | 8/8 final gates green, floor audit clean | all S1–S10 verified |

Scenario: n/a (without-scenario track) · Codemap: n/a (without-codemap) · Findings: 0 open · Cleanup: done

Verified — ready for the user's release decision
