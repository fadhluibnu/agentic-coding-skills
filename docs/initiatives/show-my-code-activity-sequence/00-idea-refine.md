# Idea Refinement: Show My Code — Hybrid Activity & Sequence Diagram

## Confirmed Intent (Stage 1 — Approved 2026-12-28)

- **Outcome:** Mengganti tampilan drill-down `Inspect logic on canvas` di `show-my-code` (di dalam UI asli `templates/map.html` — sidebar, Journeys, Export, `Ctrl+K`, zoom/pan tetap utuh) menjadi **Hybrid Activity + Sequence Diagram** vertikal (top-to-bottom), **1 diagram kronologis per fungsi** (berpindah via tab/daftar fungsi di dalam node), dengan swimlane otomatis per peserta nyata (`User/Caller | Komponen/File ini | Helper/Trait | API/Backend`), titik Start ● → kotak aksi / panah call solid `→` / self-call logic / cabang kondisi (`if/else` atau sukses vs error) / panah return putus-putus `<--` → titik End ◉. **Peta awal (Module Map) tetap 100% seperti asli `show-my-code` — gabungan diagram ini hanya muncul saat masuk ke mode detail / klik `Inspect logic on canvas` (atau double-click node).**
- **User:** Developer (khususnya frontend & fullstack) yang ingin memverifikasi alur logic kode *existing* (AS-IS) maupun rancangan *Stage 3 Blueprint* (TO-BE) secara kronologis tanpa bingung membaca kotak terpisah-pisah.
- **Why now:** Prototipe 4-kolom sebelumnya terasa membingungkan karena memecah satu alur kronologis ke kolom terpisah (`Triggers`, `Actions`, `Core`, `Helpers`), sedangkan perpaduan Activity + Sequence Diagram mengikuti alur eksekusi alami dari atas ke bawah.
- **Success:**
  1. `codemap.json` mendukung field terstruktur opsional untuk alur fungsi (`participants` & `sequence` bertipe `action`, `call`, `self`, `branch`/`alt`, `return`) dengan fallback otomatis untuk `codemap.json` lama.
  2. Klik `Inspect logic on canvas` (atau double-click node) membuka diagram Activity + Sequence langsung di canvas `#map` SVG dengan pemilih fungsi, panah rapi, klik langkah untuk detail lengkap (params, response, kondisi), dan klik/double-click peserta helper lintas-modul untuk lompat ke modulnya.
  3. Diuji secara visual dulu pada kloningan `flapping-ont`, lalu diterapkan ke `skills/show-my-code/` (plus instruksi di `SKILL.md` dan 4 conductor) dengan `npm run validate` dan `npm test` lulus 100%.
- **Constraint:** 100% di dalam arsitektur asli `show-my-code` (DOM-safe tanpa `innerHTML` data, CSP SHA-256 valid, nol dependensi npm baru, lolos secret/PII guard di `validate.mjs`, backward-compatible dengan `codemap.json` lama, dan tidak mengubah folder proyek `dbaccess`).
- **Out of scope:** Mengubah peta awal Module Map, menambah library diagram pihak ketiga (Mermaid/D3/JointJS), atau mengubah kode aplikasi di `D:/PROJECT/dbaccess`.

---

## Problem Statement

How might we render each node's internal function logic inside `show-my-code`'s `Inspect logic on canvas` drill-down as a clean, chronological top-to-bottom Hybrid Activity + Sequence Diagram (without altering the initial Module Map) so developers can verify execution order, parameters, helper calls, API requests/responses, and `if/else` branches at a glance?

## Recommended Direction

**Direction A — Swimlane Lifelines + Compact Action Cards + `ALT` Decision Blocks + Function Switcher Tabs.**

The initial Module Map view stays 100% identical to upstream `show-my-code`. Only when the user clicks **`Inspect logic on canvas`** (or double-clicks a node on the map) does `#map` switch into the Hybrid Activity + Sequence Diagram for that node:

1. **Function Switcher Bar (top of `#inset`):** horizontal pills/tabs listing every function in the active node (e.g. `mount`, `loadInitialData`, `applySearch`, `resetSearch`, `setPage`, `handleRefresh`, `render`), defaulting to the richest/main function (`render` if present, otherwise the first function). Switching tabs re-renders the SVG diagram immediately and fits it smoothly to the viewport.
2. **Automatic Swimlanes & Lifelines (top-to-bottom):** participants are laid out left-to-right across the top (`User / Caller` → `<Current Component>` → `<Helper / Trait>` → `<API Endpoint(s)>`) with dashed vertical lifelines and subtle activation bars. Clicking/double-clicking a cross-module helper participant jumps straight to that helper node's diagram.
3. **Chronological Activity + Sequence Elements:**
   - **● Start node** on the initiating participant's lifeline.
   - **Rounded Action boxes** centered on a participant's lifeline for internal state mutations or view rendering (`Trim $search → $appliedSearch`, `Reset $page = 1`).
   - **Solid Call arrows (`→`)** crossing swimlanes with method/function signature & key params (`cleanQueryParams(cat, area, ...)`, `GET /api/v1/flapping-ont/detail`).
   - **Self-call loops (`↩`)** on a lifeline for internal validation/guard logic (`Guard: if empty($cat)`).
   - **`ALT / IF-ELSE` frames** wrapping conditional branches (e.g. `[cat is empty]` vs `[cat is set]`, or `[200 OK]` vs `[Error / Empty]`) with clear branch dividers and condition tags.
   - **Dashed Return arrows (`<--`)** carrying return values, payloads, or error states back to the caller.
   - **◉ End node** (bullseye circle) terminating the flow cleanly.
4. **Right Details Panel Sync:** clicking any step, arrow, or participant in the diagram highlights it and opens its complete details (signature, params, returns, condition, API response shape, doc source) in the native `show-my-code` right panel.
5. **Backward-Compatible Schema:** `nodes[].functions[]` gains optional `participants` and `sequence` arrays validated by `validate.mjs`. Any existing `codemap.json` that only has `logic` + `calls` + `apis` automatically synthesizes a valid Activity + Sequence diagram on the fly.

## Key Assumptions to Validate

- [ ] Pure SVG DOM rendering inside `shared/render.js` (no external diagram libraries) can compute non-overlapping vertical row heights for wrapped labels, `ALT` frames, and return arrows cleanly across 2–5 swimlanes.
- [ ] Extending `validate.mjs` with optional `participants` and `sequence` stays within `MAX_DEPTH = 8` and `MAX_STRINGS = 20_000` (needs check: `nodes[].functions[].sequence[].branches[].steps[]` depth!).
- [ ] Double-click and single-click handling via `pointerup` works reliably on both the initial Module Map and inside the Hybrid Activity + Sequence SVG without conflicting with pan/zoom.

## MVP Scope

**In:**
- Optional schema fields on `nodes[].functions[]` (`trigger`, `mutates`, `participants`, `sequence` supporting `action`, `call`, `self`, `return`, `alt` with `branches`) + strict validation in `scripts/validate.mjs` + updated `references/codemap-schema.md`.
- `SMCRender.renderActivitySequence(svg, codemap, nodeId, fnIndex, opts)` in `shared/render.js` + automatic synthesizer fallback for legacy `codemap.json` without `sequence`.
- Native function switcher tab bar + drill-down wiring in `templates/map.html`, `shared/ui.js`, `shared/ui.css`, `shared/theme.css` (initial Module Map untouched).
- Visual verification on cloned `flapping-ont` preview first, then clean rollout into `skills/show-my-code/`, `SKILL.md`, and the 4 conductors, plus unit tests in `scripts/test/` and removal of temporary `.preview/`.

**Out:**
- Changing the initial Module Map layout or cards.
- Adding third-party diagramming libraries (Mermaid, D3, JointJS).
- Modifying any files inside `D:/PROJECT/dbaccess`.
- Rendering `video.mp4` for drill-down diagrams (drill-down is interactive HTML/SVG).

## Not Doing (and Why)

- **Putting Activity+Sequence on the initial Module Map** — violates user intent; the initial map must stay a clean high-level module architecture view.
- **Bundling Mermaid.js or external SVG libraries** — breaks zero-dependency self-contained HTML and strict hash-based CSP in `build-map.mjs`.
- **Deeply nested `alt` inside `alt` inside `alt`** — blows past `MAX_DEPTH = 8` and creates unreadable diagrams; keep `alt` branches flat (1 level of branching per step).
- **Mandatory `sequence` field** — would break existing `codemap.json` files; keeping it optional with auto-synthesis guarantees 100% backward compatibility.

## Open Questions

- None blocking Stage 3 (`01-spec.md`).
