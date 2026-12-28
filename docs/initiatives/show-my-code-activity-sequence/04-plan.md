# Implementation Plan: Show My Code — Hybrid Activity & Sequence Diagram

Initiative: show-my-code-activity-sequence · Track: without-scenario · Codemap: without-codemap · Spec: 01-spec.md · Bar: 02-constraints.md · Scenario: n/a (without-scenario track)

## Overview

Implement Direction A — a pure-SVG, DOM-safe **Hybrid Activity + Sequence Diagram** inside `show-my-code`'s `Inspect logic on canvas` drill-down view (leaving the initial Module Map 100% unchanged). Each function in a node gets one chronological top-to-bottom diagram selectable via a native function switcher bar, with automatic swimlanes (`User/Caller | Component | Helper | API`), ● Start, rounded action boxes, solid call arrows, self-call loops, flat-`branch` `ALT` frames, dashed return arrows, and ◉ End, plus full backward compatibility for legacy `codemap.json` files.

## Architecture Decisions

- **Flat `branch` grouping for `ALT` frames:** consecutive `sequence[]` items sharing the same `branch` string render inside a visual `ALT` frame with dashed dividers between adjacent branches. Keeps JSON depth ≤ 7 (strictly inside `MAX_DEPTH = 8`) and prevents LLM nesting mistakes.
- **Zero external libraries, DOM-safe SVG:** built directly into `shared/render.js` using SVG DOM + `textContent` so self-contained HTML and hash-based CSP stay intact.
- **Visual gate before final cleanup:** Task 4 builds `.preview/flapping-ont/index.html` using the real `skills/show-my-code/` pipeline so the user verifies the visual diagram in the browser at Checkpoint 2 before `.preview/` is removed in Task 6.

## Task List

### Phase 1: Schema, Validator & Unit Tests

#### Task 1: Extend `validate.mjs`, `codemap-schema.md`, and add `scripts/test/show-my-code.test.mjs`
- [x] **Task 1: Extend `validate.mjs`, `codemap-schema.md`, and unit tests** — **Tier 1**

**Description:** Add optional fields `trigger`, `mutates`, `participants[]` (`id`, `label`, `kind`: `actor | component | helper | api | data`), and `sequence[]` (`kind`: `action | call | self | return`, `actor`, `from`, `to`, `label`, `detail`, `branch`) to `nodes[].functions[]` in `skills/show-my-code/scripts/validate.mjs` and document them in `skills/show-my-code/references/codemap-schema.md`. Validate required fields per `kind`, verify participant id references, keep `MAX_DEPTH = 8` untouched, and write unit tests in `scripts/test/show-my-code.test.mjs` covering valid sequences, invalid `kind`, unknown participant ids, secret leaks inside `sequence`, and backward-compatible legacy codemaps.

**Satisfies:** S2, S3, S9

**Acceptance criteria:**
- [ ] Valid `codemap.json` with `participants` + `sequence` (including `branch`) passes `validateCodemap` with 0 errors and stays within `MAX_DEPTH = 8`.
- [ ] Invalid `kind`, unknown participant id, unknown key, or secret inside `sequence` produces clear validation errors.
- [ ] Legacy `codemap.json` without `participants`/`sequence` still passes with 0 errors.

**Verification:**
- [ ] `node --check skills/show-my-code/scripts/validate.mjs`
- [ ] `npm test`

**Dependencies:** None

**Files likely touched:**
- `skills/show-my-code/scripts/validate.mjs`
- `skills/show-my-code/references/codemap-schema.md`
- `scripts/test/show-my-code.test.mjs`

**Estimated scope:** S (3 files)

**Review tier:** **1** — new schema validation branching logic + invariant unit tests (does not write user files or decide access/billing) — trigger: validation branches in `validate.mjs`.

**Needs approval:** none

---

### Checkpoint 1: Schema & Validator (After Task 1)
- [ ] `npm test` passes (installer + show-my-code validator tests)
- [ ] `npm run validate` exits `0`

---

### Phase 2: Hybrid Activity + Sequence Renderer, Native UI Wiring & Visual Gate

#### Task 2: Build `SMCRender.renderActivitySequence` and legacy synthesizer in `shared/render.js` + `shared/theme.css`
- [x] **Task 2: Build `renderActivitySequence` + legacy synthesizer in `shared/render.js` & `shared/theme.css`** — **Tier 1**

**Description:** Implement `SMCRender.renderActivitySequence(svg, codemap, nodeId, fnIndex, opts)` in `skills/show-my-code/shared/render.js` (DOM-safe `textContent` only) and add SVG styles in `skills/show-my-code/shared/theme.css`. Automatically synthesize `participants` and `sequence` from `trigger`, `logic`, `calls`, and `apis` when a function omits them. Render swimlane header boxes (marking cross-module helper owners for jump), vertical dashed lifelines, activation bars, ● Start node, rounded action cards, solid horizontal call arrows (`→`), self-call loops (`↩`), `ALT` decision frames with condition tags and dashed dividers for consecutive `branch` steps, dashed return arrows (`<--`), and ◉ End node (bullseye) with dynamic non-overlapping row heights.

**Satisfies:** S3, S4

**Acceptance criteria:**
- [ ] Zero `.innerHTML` usage; pure SVG DOM + `textContent`.
- [ ] Renders both rich `sequence`-backed functions and legacy functions (without `sequence`) cleanly with zero overlapping elements.
- [ ] Returns `{ root, items, width, height, participants, steps, node, fn, fnIndex }` so `map.html` can wire selection, highlighting, and cross-module helper jump.

**Verification:**
- [ ] `node --check skills/show-my-code/shared/render.js`
- [ ] DOM safety check (`0` `.innerHTML`)
- [ ] `npm test` (extend `show-my-code.test.mjs` to test `buildMap` output)

**Dependencies:** Task 1

**Files likely touched:**
- `skills/show-my-code/shared/render.js`
- `skills/show-my-code/shared/theme.css`
- `scripts/test/show-my-code.test.mjs`

**Estimated scope:** M (3 files)

**Review tier:** **1** — new SVG layout and legacy-synthesis branching logic — trigger: vertical row layout, `ALT` grouping, and cross-swimlane arrow math in `shared/render.js`.

**Needs approval:** none

---

#### Task 3: Wire drill-down mode, function switcher bar, step details, and `pointerup` double-click in `ui.js`, `ui.css`, and `templates/map.html`
- [x] **Task 3: Wire native drill-down UI and function switcher in `ui.js`, `ui.css`, `map.html`** — **Tier 1**

**Description:** Add the `Inspect logic on canvas` CTA button to `SMCUI.detailsPart`, add `SMCUI.drillBar` (horizontal function switcher tabs at top of `#inset`) and `SMCUI.detailsSequenceItem` (details for clicked step/arrow/participant) in `shared/ui.js` + `shared/ui.css`. Wire drill-down enter/exit (`enterDrill(nodeId, fnIndex)` / `exitDrill()`), `pointerup`-based double-click (on Module Map nodes and cross-module helper participants), breadcrumb `Map / <Node> · Logic`, and `Esc` exit in `templates/map.html`. Keep the initial Module Map view 100% untouched.

**Satisfies:** S1, S5, S6, S9

**Acceptance criteria:**
- [ ] Initial Module Map loads identically to upstream (no Activity+Sequence elements on initial load).
- [ ] Clicking `Inspect logic on canvas` or double-clicking a node enters drill-down, shows the function switcher bar, defaults to `render` (or first function), and fits smoothly to viewport.
- [ ] Clicking any step/participant highlights it and shows full details in the right panel; double-clicking a cross-module helper participant jumps to that helper node's diagram; `Esc`, breadcrumb `Map`, and Back cleanly restore the Module Map.

**Verification:**
- [ ] `node --check skills/show-my-code/shared/ui.js`
- [ ] DOM safety check (`0` `.innerHTML`)
- [ ] `npm test` (`buildMap` generates valid self-contained HTML with valid CSP hashes)

**Dependencies:** Task 2

**Files likely touched:**
- `skills/show-my-code/shared/ui.js`
- `skills/show-my-code/shared/ui.css`
- `skills/show-my-code/templates/map.html`
- `scripts/test/show-my-code.test.mjs`

**Estimated scope:** M (4 files)

**Review tier:** **1** — interactive UI state transitions (drill-down enter/exit, camera restore, pointerup double-click) — trigger: event handlers and state transitions in `templates/map.html` and `shared/ui.js`.

**Needs approval:** none

---

#### Task 4: Build & visually verify cloned `flapping-ont` preview with real `build-map.mjs`
- [x] **Task 4: Build & visually verify cloned `flapping-ont` preview** — **Tier 0**

**Description:** Update `.preview/flapping-ont/codemap.json` with rich `participants` and `sequence` (including `ALT` `if/else` branches on `DetailCard::render`, `SummaryTab::render`, and `FlappingOntHelpers::resolveBackUrl`), validate it with `skills/show-my-code/scripts/validate.mjs`, build `.preview/flapping-ont/index.html` with `skills/show-my-code/scripts/build-map.mjs`, and stop at Checkpoint 2 for user visual review in the browser.

**Satisfies:** S7

**Acceptance criteria:**
- [ ] `skills/show-my-code/scripts/validate.mjs .preview/flapping-ont/codemap.json` exits `0` with 0 errors.
- [ ] `skills/show-my-code/scripts/build-map.mjs` generates `.preview/flapping-ont/index.html` cleanly.
- [ ] User visually confirms the Hybrid Activity + Sequence Diagram in the browser at Checkpoint 2.

**Verification:**
- [ ] `node skills/show-my-code/scripts/validate.mjs .preview/flapping-ont/codemap.json`
- [ ] `node skills/show-my-code/scripts/build-map.mjs .preview/flapping-ont/codemap.json --out .preview/flapping-ont/index.html`

**Dependencies:** Task 3

**Files likely touched:**
- `.preview/flapping-ont/codemap.json` (temporary preview only — removed in Task 6)
- `.preview/flapping-ont/index.html` (temporary preview only — removed in Task 6)

**Estimated scope:** S (preview fixture only)

**Review tier:** **0** — preview data generation and user visual review gate — trigger: temporary `.preview/` fixture.

**Needs approval:** none

---

### Checkpoint 2: Visual Review Gate (After Tasks 2–4)
- [x] User visually inspected `.preview/flapping-ont/index.html` in the browser and confirmed the Hybrid Activity + Sequence Diagram meets expectations
- [x] `npm test` and DOM safety checks pass
- [x] Review with the user before proceeding to Phase 3

---

### Phase 3: Skill Instructions, Cleanup & Final Verification

#### Task 5: Update `skills/show-my-code/SKILL.md` and 4 conductor skills
- [x] **Task 5: Update `show-my-code/SKILL.md` and 4 conductor skills** — **Tier 0**

**Description:** Update `skills/show-my-code/SKILL.md` to explain how to author `participants` and `sequence` (including `branch` for `if/else` and success/error paths) for Single Module Mode and Mode 4 Planned Blueprint (TO-BE), and add a concise mention in `define-and-plan`, `build-and-verify`, `frontend-define-and-plan`, and `frontend-build-and-verify`. Keep every `SKILL.md` ≤ 500 lines.

**Satisfies:** S8, S9

**Acceptance criteria:**
- [ ] `skills/show-my-code/SKILL.md` clearly documents `participants` and `sequence` authoring and stays ≤ 500 lines.
- [ ] `npm run validate` exits `0` (`24 skills checked — 0 error(s), 0 warning(s)`).

**Verification:**
- [ ] `npm run validate`
- [ ] `SKILL.md` line-count check from `02-constraints.md`

**Dependencies:** Task 4 (after Checkpoint 2 approval)

**Files likely touched:**
- `skills/show-my-code/SKILL.md`
- `skills/define-and-plan/SKILL.md`
- `skills/build-and-verify/SKILL.md`
- `skills/frontend-define-and-plan/SKILL.md`
- `skills/frontend-build-and-verify/SKILL.md`

**Estimated scope:** S (5 files, small targeted edits)

**Review tier:** **0** — skill documentation updates only — trigger: `.md` edits validated by `npm run validate`.

**Needs approval:** none

---

#### Task 6: Remove `.preview/`, run all `02-constraints.md` gates, and confirm S1…S9 traceability
- [x] **Task 6: Clean `.preview/` and run full verification gates** — **Tier 0**

#### Task 7: Apply approved EN | ID bilingual toggle (`i18n`), concise action-box guidance, and unit tests
- [x] **Task 7: Apply EN | ID toggle (`i18n`), refine `SKILL.md` & `codemap-schema.md`, add unit tests** — **Tier 1**

**Satisfies:** S8, S9, S10

#### Task 8: Run full verification gates, commit & push to `origin/main`, and sync Antigravity global skills
- [x] **Task 8: Final gates, commit, push, and sync to `~/.gemini/config/skills/`** — **Tier 0**

**Satisfies:** S1…S10

**Description:** Delete the temporary `.preview/` directory, run every check in `02-constraints.md` (`npm run validate`, `npm test`, `node --check`, DOM safety, zero-deps, `SKILL.md` line counts), audit `git status`/`git diff` against the Floor rules, and mark `STATUS.md` as `Verified — ready for the user's release decision`.

**Satisfies:** S1, S2, S3, S4, S5, S6, S7, S8, S9

**Acceptance criteria:**
- [ ] `.preview/` is completely removed from the workspace.
- [ ] All `02-constraints.md` gates pass with exit code `0`.
- [ ] Every criterion `S1…S9` traces to completed tasks and verified gate evidence.

**Verification:**
- [ ] All commands in `02-constraints.md`

**Dependencies:** Task 5

**Files likely touched:**
- `docs/initiatives/show-my-code-activity-sequence/STATUS.md`

**Estimated scope:** XS (cleanup + verification)

**Review tier:** **0** — cleanup and verification run only — trigger: no production code changes.

**Needs approval:** none

---

### Checkpoint 3: Complete
- [x] All criteria `S1…S9` verified and `.preview/` cleaned
- [x] `STATUS.md` ends at `Verified — ready for the user's release decision`
- [x] Ready for user's commit/push & local Antigravity sync decision

## Traceability

| Criterion | Tasks | Verification gate |
|---|---|---|
| S1 (Initial Module Map untouched; drill-down only on Inspect/dblclick) | 3, 4, 6 | Visual review at Checkpoint 2 + `npm test` |
| S2 (`participants` & `sequence` schema + strict validation inside `MAX_DEPTH = 8`) | 1, 6 | `npm test` (`show-my-code.test.mjs`) |
| S3 (Legacy `codemap.json` backward compatibility + auto-synthesizer) | 1, 2, 6 | `npm test` (`show-my-code.test.mjs`) |
| S4 (Pure-SVG Activity+Sequence renderer: lifelines, Start/End, actions, calls, self-calls, ALT, returns) | 2, 4, 6 | Visual review + DOM safety check + `npm test` |
| S5 (Function switcher tabs, Esc/breadcrumb restore) | 3, 4, 6 | Visual review at Checkpoint 2 |
| S6 (Step detail panel + `pointerup` double-click cross-module helper jump) | 3, 4, 6 | Visual review at Checkpoint 2 |
| S7 (Cloned `flapping-ont` preview verified then `.preview/` removed) | 4, 6 | Checkpoint 2 approval + `.preview/` removal check |
| S8 (`SKILL.md` + 4 conductor instructions ≤ 500 lines) | 5, 6 | `npm run validate` + line-count check |
| S9 (`show-my-code.test.mjs` + `npm run validate` + `npm test` pass) | 1–6 | `npm run validate` && `npm test` |

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Long labels overflowing swimlane width | Med | Auto-wrap labels into multi-line SVG `<text>` and compute dynamic row heights + swimlane spacing |
| `setPointerCapture` swallowing `dblclick` | High | Detect double-click in `pointerup` with 380ms window (proven fix) |
| Breaking `build-map.mjs` CSP hash or `report.html` | High | Keep zero `innerHTML`, keep existing `SMCRender.renderMap` untouched, test via real `buildMap()` |

## Open Questions

- None.
