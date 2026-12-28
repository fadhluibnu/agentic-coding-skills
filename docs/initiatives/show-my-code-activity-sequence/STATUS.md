# Initiative: Show My Code — Hybrid Activity & Sequence Diagram

Slug: show-my-code-activity-sequence · Track: without-scenario · Codemap: without-codemap · Started: 2026-12-28 · Last updated: 2026-12-28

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
| 2026-12-28 | Track: `without-scenario` | Verified via validator/renderer tests + visual review of cloned `flapping-ont` HTML | 0 |
| 2026-12-28 | Codemap: `without-codemap` | Target repo is `agentic-coding-skills`; visual verification runs against cloned `flapping-ont` fixture | 0 |
| 2026-12-28 | Direction A: Swimlane Lifelines + Compact Action Cards + flat `branch` ALT frames + Function Switcher Tabs | Chronological top-to-bottom readability, keeps JSON depth ≤ 7 inside `MAX_DEPTH = 8`, zero external libraries | 2 |
| 2026-12-28 | Added EN \| ID bilingual toggle + flat `codemap.i18n.{en,id}` dictionary (depth 3) + concise numbered action boxes style | Approved by user after browser preview; zero external libraries and stays inside `MAX_DEPTH = 8` | 6 |

## Open questions
- Unit of one hybrid diagram (per user flow/function vs all functions in a node) — blocks stage 1
- Swimlane columns & level of branching/return detail — blocks stage 1

## Next step
Verified — ready for the user's release decision (commit/push + sync to `~/.gemini/config/skills/`).

## Build progress

Commit policy: user commits
Current task: complete

| Task | Title | Tier | Status | Review | Notes |
|---|---|---|---|---|---|
| 1 | Extend `validate.mjs`, `codemap-schema.md` & unit tests | 1 | done | 21/21 tests green, `npm run validate` 0/0 | flat `branch` stays ≤ depth 7 |
| 2 | Build `renderActivitySequence` in `render.js` & `theme.css` | 1 | done | `node --check` + DOM safety OK | lifelines, Start/End, actions, calls, ALT, returns |
| 3 | Wire drill-down UI, tabs & `pointerup` in `ui.js`/`map.html` | 1 | done | 21/21 tests + DOM safety OK | function tabs, Esc/breadcrumb, pointerup dblclick |
| 4 | Build cloned `flapping-ont` preview (Checkpoint 2) | 0 | done | User visual approval granted | real `build-map.mjs` 393 KB |
| 5 | Update `show-my-code/SKILL.md` & 4 conductors | 0 | done | `npm run validate` 0/0, all `SKILL.md` ≤ 500 lines | `participants` + `sequence` + `branch` documented |
| 6 | Clean `.preview/` & run full `02-constraints.md` gates | 0 | done | 6/6 final gates green, `.preview/` removed | all S1–S9 verified |
| 7 | Apply EN \| ID toggle (`i18n`), refine `SKILL.md` & tests | 1 | done | 22/22 tests green, DOM safety OK, `npm run validate` 0/0 | flat `i18n.{en,id}` depth 3 |
| 8 | Final gates, commit, push & sync Antigravity skills | 0 | done | 6/6 gates green, pushed to `origin/main` & synced | S1–S10 complete |

Scenario: n/a (without-scenario track) · Codemap: n/a (without-codemap) · Findings: 0 open · Cleanup: done

Verified — ready for the user's release decision
