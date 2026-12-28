# Spec: Show My Code — Hybrid Activity & Sequence Diagram

## Objective

Upgrade `show-my-code`'s interactive drill-down (`Inspect logic on canvas`) inside `templates/map.html` so each node's functions render as a chronological top-to-bottom **Hybrid Activity + Sequence Diagram** (swimlane participants + lifelines + ● Start + rounded action boxes + solid call arrows + self-calls + `ALT` conditional blocks + dashed return arrows + ◉ End), selectable via a function switcher tab bar, while keeping the initial Module Map view 100% untouched.

## Success Criteria

- **S1.** The initial Module Map view in `index.html` (layout, cards, edges, Journeys, sidebar, Display, Export, `Ctrl+K`) remains 100% identical to upstream `show-my-code`; the Hybrid Activity + Sequence Diagram appears **only** when entering `Inspect logic on canvas` (via the details panel CTA button or double-clicking a node).
- **S2.** `scripts/validate.mjs` and `references/codemap-schema.md` support optional fields on `nodes[].functions[]`: `trigger` (≤ 80 chars), `mutates` (0–8 strings, ≤ 64 chars), `participants` (2–6 objects `{ id, label, kind }` where `kind` is `actor | component | helper | api | data`), and `sequence` (1–24 objects `{ kind, actor?, from?, to?, label, detail?, branch? }` where `kind` is `action | call | self | return`), keeping JSON nesting ≤ 7 (strictly inside `MAX_DEPTH = 8`), passing secret/PII/invisible-char guards, and rejecting unknown keys or invalid `kind` / participant references.
- **S3.** Backward compatibility: any `codemap.json` whose `nodes[].functions[]` omit `participants` and `sequence` still validates with 0 errors and automatically synthesizes a chronological Activity + Sequence diagram from `trigger`, `logic`, `calls`, and `apis`.
- **S4.** `SMCRender.renderActivitySequence(svg, codemap, nodeId, fnIndex, opts)` renders a pure-SVG, DOM-safe (zero `innerHTML` with data) vertical top-to-bottom diagram inside `#map` featuring: swimlane header boxes with dashed vertical lifelines and activation bars, ● Start node, rounded Activity action boxes, solid horizontal call arrows (`→`), self-call loops (`↩`), visual `ALT` frames grouping consecutive steps with `branch` labels and dashed branch dividers, dashed return arrows (`<--`), and ◉ End node (bullseye), with non-overlapping dynamic row spacing.
- **S5.** In drill-down mode, a native function switcher bar sits at the top of `#inset` listing all functions in the active node (defaulting to `render` if present, else index `0`), switching diagrams smoothly on click and fitting to viewport; breadcrumb `Map`, panel Back button, and `Esc` cleanly restore the Module Map and previous camera.
- **S6.** Clicking any step/action/arrow/participant in the diagram highlights it and displays full details (`params`, `returns`, `detail`, `branch`, API contract, file path) in the native right details panel; double-clicking a cross-module helper participant header (handled reliably in `pointerup`, immune to `setPointerCapture`) jumps directly to that helper node's Activity + Sequence diagram.
- **S7.** Visual prototype is verified on cloned `flapping-ont` data (`.preview/flapping-ont/index.html`) before rolling out to `skills/show-my-code/`, and temporary `.preview/` artifacts are removed before final verification so the repo stays clean.
- **S8.** `skills/show-my-code/SKILL.md` and the four conductors (`define-and-plan`, `build-and-verify`, `frontend-define-and-plan`, `frontend-build-and-verify`) document how to populate `participants` & `sequence` (including `branch` for `if/else` & error paths) in Single Module Mode and Stage 3 Planned Blueprint (TO-BE) Mode while keeping every `SKILL.md` ≤ 500 lines.
- **S9.** Automated unit tests (`scripts/test/show-my-code.test.mjs`) verify `validateCodemap` (valid sequence, invalid kind, unknown participant id, secret leak inside sequence, backward-compatible legacy codemap) and `buildMap` (generates valid self-contained HTML with CSP hashes and `renderActivitySequence`), and both `npm run validate` (0 errors, 0 warnings) and `npm test` (100% pass) exit `0`.
- **S10.** Bilingual **EN | ID** toggle in header (persisted in `localStorage`) translates all UI chrome automatically and overlays optional flat `codemap.i18n.{en,id}` translations (depth ≤ 3, validated by `validate.mjs` including secret/PII guard) on both the Module Map and the Hybrid Activity + Sequence Diagram (`Start`/`Mulai`, `End`/`Selesai`, action steps, `ALT` branch conditions).

## Tech Stack

- **Renderer & UI:** Vanilla ES5-compatible browser scripts (`shared/render.js`, `shared/ui.js`, `templates/map.html`) + CSS (`shared/theme.css`, `shared/ui.css`) — zero external libraries, strict hash-based CSP.
- **Validator & Build:** Node.js ≥ 18 ESM (`scripts/validate.mjs`, `scripts/build-map.mjs`).
- **Tests:** Built-in `node --test` (`scripts/test/show-my-code.test.mjs` alongside existing `scripts/test/installer.test.mjs`).

## Commands

```bash
# Validate all 24 skills and relative links
npm run validate

# Run all unit tests (installer + show-my-code)
npm test

# Syntax check show-my-code scripts & shared browser files
node --check skills/show-my-code/scripts/validate.mjs && node --check skills/show-my-code/shared/render.js && node --check skills/show-my-code/shared/ui.js

# Validate & build cloned flapping-ont preview
node skills/show-my-code/scripts/validate.mjs .preview/flapping-ont/codemap.json
node skills/show-my-code/scripts/build-map.mjs .preview/flapping-ont/codemap.json --out .preview/flapping-ont/index.html
```

## Project Structure

```text
skills/show-my-code/
├── references/codemap-schema.md    # Document participants & sequence schema
├── scripts/validate.mjs            # Validate participants & sequence (strict keys, refs, secrets)
├── shared/render.js                # SMCRender.renderActivitySequence + legacy synthesizer
├── shared/theme.css                # SVG styles for lifelines, action boxes, ALT frames, arrows
├── shared/ui.js                    # Inspect CTA button, function switcher bar, step details view
├── shared/ui.css                   # Function tab bar & details panel styles
├── templates/map.html              # Drill-down state, pointerup dblclick, Esc/breadcrumb exit
└── SKILL.md                        # Guidance for populating sequence & branch flows
scripts/test/
└── show-my-code.test.mjs           # Unit tests for validator + buildMap
```

## Code Style

- Browser scripts (`shared/*.js`, `templates/map.html`): DOM APIs + `textContent` only (never `innerHTML` with user/codemap data); `var` / IIFE style matching existing codebase; no external imports.
- Example `sequence` entry in `codemap.json`:
  ```json
  {
    "participants": [
      { "id": "user", "label": "User", "kind": "actor" },
      { "id": "card", "label": "DetailCard.php", "kind": "component" },
      { "id": "helpers", "label": "Module Helpers", "kind": "helper" },
      { "id": "api", "label": "GET /flapping-ont/detail", "kind": "api" }
    ],
    "sequence": [
      { "kind": "self", "actor": "card", "label": "Guard: check if cat is empty" },
      { "kind": "return", "from": "card", "to": "user", "label": "Render empty detail-card", "branch": "if cat is empty" },
      { "kind": "call", "from": "card", "to": "helpers", "label": "cleanQueryParams(cat, area, page)", "branch": "else (cat is set)" },
      { "kind": "call", "from": "card", "to": "api", "label": "GET /api/v1/flapping-ont/detail", "detail": "params: cat, area, district, page", "branch": "else (cat is set)" },
      { "kind": "return", "from": "api", "to": "card", "label": "200 OK { data: OntRow[], meta }", "branch": "else (cat is set)" },
      { "kind": "return", "from": "card", "to": "user", "label": "Render detail-card view + CSV link", "branch": "else (cat is set)" }
    ]
  }
  ```

## Testing Strategy

- **Unit tests (`node --test`):** test `validateCodemap` on valid sequences, invalid `kind`, unknown participant ids, secret strings inside `sequence`, and legacy codemaps without `sequence`; test `buildMap` output contains `renderActivitySequence` and valid CSP.
- **Visual review gate:** build `.preview/flapping-ont/index.html` using the real `skills/show-my-code/scripts/build-map.mjs` and inspect with the user before cleaning `.preview/`.
- **Repo gates:** `npm run validate`, `npm test`, `node --check`, and `SKILL.md` line-count check (≤ 500 lines).

## Boundaries

- **Always:** keep initial Module Map untouched; use DOM-safe `textContent` only; run `npm run validate` and `npm test` after edits; keep `MAX_DEPTH = 8` intact.
- **Ask first:** adding any npm dependency, changing `AGENTS.md`, or committing/pushing to git.
- **Never:** bundle third-party diagram libraries (Mermaid/D3); touch files in `D:/PROJECT/dbaccess`; leave `.preview/` untracked in git at finish.

## Out of Scope

- Changing the initial Module Map view.
- Adding third-party diagramming libraries.
- Rendering MP4 videos for drill-down diagrams.
- Modifying `D:/PROJECT/dbaccess`.

## Open Questions

- None blocking approval.
