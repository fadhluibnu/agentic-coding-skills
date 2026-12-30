---
name: frontend-define-and-plan
description: Runs a frontend-optimized Define & Planning workflow for UI features or refactors — supporting mock-only UI slicing or api-integrated wiring from Postman .json or Markdown .md API docs without ever calling or testing live APIs, across with-scenario and without-scenario tracks with STATUS.md. Use when planning frontend features, pages, refactors, UI slicing with mock data, or client integrations from Postman .json or Markdown API docs without probing APIs manually.
---

# Frontend Define and Plan

## Overview

A frontend-optimized conductor for Define & Planning, built to run alongside (without modifying) `define-and-plan`. It follows the same persistent, resumable stage-by-stage workflow in `STATUS.md`, tuned specifically for frontend engineering: UI flows, component architecture, client state, form validation, accessibility, responsive behavior, and typed frontend API contracts.

Two non-negotiable rules govern API work throughout this workflow:

1. **API contracts come strictly from static documentation** — Postman Collection `.json` files or Markdown `.md` API docs provided in or alongside the project.
2. **Never test, call, or probe any API manually** — do not run `curl`, `wget`, HTTP client scripts, `fetch`, `Invoke-RestMethod`, Postman/Newman CLI, or live browser/network probes against endpoints.

It is configured by four parameters recorded in `STATUS.md`: **`Type`** (`feature` or `refactor`), **`Integration`** (`mock-only` for UI slicing first using local mock data behind a clean data-layer boundary, or `api-integrated` for wiring from Postman `.json` / `.md` docs—or existing codebase contracts on unchanged refactors—with zero leftover mock data or hardcoded potentially-dynamic data in production code), **`Track`** (`with-scenario` for 6 stages with UI-only mocked flows, or `without-scenario` for 5 stages omitting stage 5), and **`Codemap`** (`with-codemap` to read/update `.show-my-code/` overview and per-module maps via `show-my-code`, or `without-codemap` to skip visual codemaps). Any parameter omitted from the user's opening prompt is asked interactively, one question at a time, through the host AI agent's structured question tool.

## When to Use

- Building or planning a frontend feature, page, multi-step UI flow, or design-system integration
- Refactoring existing frontend components, hooks, stores, or layouts with zero behavior regression
- Integrating frontend views with backend endpoints documented in a Postman Collection `.json` or Markdown `.md` API doc
- Resuming a half-planned frontend initiative (`Workflow: frontend` in `STATUS.md`)
- Any frontend change that takes more than ~30 minutes, touches multiple components/routes, or needs clear UI state and contract specs before coding

**When NOT to use:**

- Backend API development or database/server implementation (use `define-and-plan`)
- Single-line CSS tweaks, copy edits, renames, or file moves
- Pure questions and explanations
- Non-interactive contexts (CI, scheduled runs, autonomous loops): interview stages need a live user

## Setup Parameters (Ask When Omitted)

Before starting stage 1, confirm these four parameters and record them in `STATUS.md`:

| Parameter | Options | Notes |
|---|---|---|
| **Type** | `feature` · `refactor` | `feature` = new UI/flow. `refactor` = restructure existing components/hooks/state with zero behavior regression (`S1…Sn` focuses on behavior parity and target structure; stages 1–2 may be brief). |
| **Integration** | `api-integrated` · `mock-only` | `mock-only` = UI slicing with local mock data behind a clean data/hook abstraction. `api-integrated` = wired to real API contracts (zero leftover production mocks). On `refactor` with unchanged API contracts, `API docs:` may be `existing codebase (no contract change)`. |
| **Track** | `with-scenario` · `without-scenario` | `with-scenario` = 6 stages (includes UI-only mocked scenario). `without-scenario` = 5 stages, omitting stage 5 (typically `(Recommended)` for `refactor`). |
| **Codemap** | `with-codemap` · `without-codemap` | `with-codemap` = read/build `.show-my-code/` overview and module maps via `show-my-code` (read-only, zero API testing; `(Recommended)` for existing or multi-module repos). `without-codemap` = skip visual codemaps. |

**Interactive prompting rule (agent-neutral):**
- If the user already specified a parameter in their prompt (e.g., `without-scenario`, `mock-only`, `api-integrated`, `refactor`, or `feature`), record it directly and **do not ask for it again**.
- For **each parameter omitted from the prompt**, ask the user **one question per call** using the host AI agent's built-in structured ask/question tool (for example, `AskUserQuestion` in Claude Code, `ask_question` in Antigravity/Gemini, or the equivalent interactive question tool in any other AI coding agent). Fall back to plain-text one-at-a-time questions only when the agent has no structured question tool.
- Place your best guess first labelled `(Recommended)` based on the repo and request, and ask in the user's language.

## API Documentation Intake (Read-Only, No Manual API Testing)

### Integration Mode Rules (`mock-only` vs `api-integrated`)

- **`mock-only`** (UI slicing with mock data, no API integration yet): `API docs:` is optional (`none (mock-only slicing)`, or a `.json`/`.md` path used purely as shape guidance for mocks). `01-spec.md` defines component structure, all UI states (`loading`, `empty`, `error`, `success`), and mock data/fixture schemas. `04-plan.md` places mock data behind a thin data/hook abstraction so later API integration requires no UI component rewrite.
- **`api-integrated`** (wired from documented APIs): `API docs:` is required — either Postman `.json` / Markdown `.md` docs, or (only for `Type: refactor` when API contracts do not change) `existing codebase (no contract change)`. `01-spec.md` must explicitly separate **Dynamic API Data** (lists, dropdown/select options, categories, counters, statuses, user profiles, configs) from **Pure UI Constants** (static copy, icons, layout constants). If any potentially dynamic data lacks an endpoint in the docs, record it in **Open Questions** and ask the user — never plan to hardcode it.
- **Transitioning mode:** When transitioning from `mock-only` to `api-integrated`, log the decision in `STATUS.md`, mark `04-plan.md` `needs re-check`, and include an explicit task in `04-plan.md` to delete all production mock data and wire the API client.

Before drafting `01-spec.md` (and confirmed at initiative start):

1. **Locate or ask for the API documentation.** On `api-integrated` (or when `mock-only` uses docs for mock shapes), check the repo first (`docs/`, `postman/`, `api/`, root), or ask the user through the host agent's structured question tool for the Postman Collection `.json` and/or Markdown `.md` API doc path(s). For `Type: refactor` with unchanged contracts, confirm `API docs: existing codebase (no contract change)`. Record the exact value in `STATUS.md` under `API docs:`. (If `mock-only` has no API docs, record `API docs: none (mock-only slicing)`.)
2. **Parse the static contract thoroughly:**
   - **Postman Collection `.json`** (v2.0/v2.1): read `info`, `item` folders/requests, `request.method`, `request.url` (path, path params, query params), `request.header`, `request.body` (raw JSON/formdata), saved `response` examples (success + error payloads/status codes), and collection `variable` definitions.
   - **Markdown `.md` API docs**: extract endpoint paths, HTTP methods, auth headers, request schemas, response schemas, error formats, and pagination/filter/sort conventions.
3. **Map every endpoint to `01-spec.md`:** include an **API Contract Map** section listing each endpoint, method, auth requirement, request/response TypeScript-ready shapes, status codes, and the frontend UI states (`loading`, `empty`, `validation error`, `server/network error`, `success`) each triggers.
4. **Never probe an API to fill gaps.** If a field type, optionality, enum value, error code, or example response is missing or ambiguous in the `.json`/`.md` files, add it to **Open Questions** in `STATUS.md` and ask the user — never send a request to a local, staging, or production endpoint to check.

## The Chain

Run in this order. Do not reorder, merge, or skip stages on your own.

| # | Stage skill | Produces | Frontend focus & gate (explicit user approval of…) |
|---|---|---|---|
| 1 | `interview-me` | Confirmed intent (first section of `00-idea-refine.md`) | UI goals, target users, API doc location; approve restated intent |
| 2 | `idea-refine` | `00-idea-refine.md` | user flow direction, MVP screens/states, and Not-Doing list |
| 3 | `spec-driven-development` | `01-spec.md` | S1…Sn criteria, UI states, responsive/a11y rules, API Contract Map from `.json`/`.md` |
| 4 | `constraint-driven-development` | `02-constraints.md` | frontend-only gates (typecheck, lint, component/unit tests with mocks, build, a11y/bundle) — **zero API tests** |
| 5 | `test-scenario` *(with-scenario track only)* | `03-test-scenario.md` | UI-only live browser/component scenario using mocked/stubbed APIs — **zero live API testing** |
| 6 | `planning-and-task-breakdown` | `04-plan.md` | vertical frontend slices (DTO/mapper → state/hooks → UI → mocked tests) + review tier per task |

### Two Tracks

- **`with-scenario`** (stages 1 → 2 → 3 → 4 → 5 → 6): creates `03-test-scenario.md` for UI-level user journeys verified strictly with mocked/stubbed API responses (never hitting real backend APIs).
- **`without-scenario`** (stages 1 → 2 → 3 → 4 → 6): omits stage 5 (`03-test-scenario.md` is not created); stage 6 still writes `04-plan.md`. In `STATUS.md`, stage 5 is marked `not applicable (without-scenario track)`. Best for component refactors, design-system work, or projects relying on unit/component tests and static gates.
- **Choosing the track:** Use the user's prompt choice directly if stated (e.g., `without-scenario` or `with-scenario`). Otherwise, ask via the host agent's structured question tool as described in **Setup Parameters**, putting the best fit first as `(Recommended)` (`without-scenario` is typically recommended for `refactor`).
- **Switching tracks mid-initiative:** Requires explicit user approval; append a row to `Decisions`, update `Track:` in `STATUS.md`, and mark `04-plan.md` as `needs re-check` if already written.

### Codemap Option (`with-codemap` vs `without-codemap`)

- **`with-codemap`:** runs at two points during planning (strictly read-only, zero API testing) and **always maps per module** whenever an initiative touches 2+ modules:
  1. **AS-IS context (before drafting `01-spec.md`):** check `.show-my-code/codemap.json` (Level 1 overview), `.show-my-code/modules/INDEX.md`, and **each affected module's** `.show-my-code/modules/<module-slug>/codemap.json`. Read existing maps as architectural context; if missing or stale, offer/run the `show-my-code` skill **one module at a time** (Single Module Mode, `--no-video`, or Batch Mode for 5+ modules; never merge multiple modules into one codemap).
  2. **TO-BE Blueprint (at the end of Stage 3, before `01-spec.md` approval):** run the `show-my-code` skill in **Planned Blueprint Mode** (`--no-video`), keeping planned blueprints separate from AS-IS maps:
     - **Single-module initiative:** write to `.show-my-code/plans/<initiative>/`.
     - **Multi-module initiative (2+ modules):** **create one dedicated TO-BE blueprint per affected module** at `.show-my-code/plans/<initiative>/<module-slug>/` — **never** combine multiple modules into one `codemap.json`. Each per-module blueprint carries its own internal UI/state/service nodes (max 12), `nodes[].apis` (traced strictly from the recorded Postman `.json` / Markdown `.md` API docs — zero live probing), and `nodes[].functions` (`name`, `file`, `params`, `returns`, `logic`, `calls`, plus `participants` & `sequence` with `branch` and `why`/`input`/`output` data traces). Optionally, `.show-my-code/plans/<initiative>/` may hold only a thin cross-module overview (1 node per module) when cross-module flows need visualizing, while every module's internal detail lives in its own `<module-slug>/` folder.
     - Record the affected module slugs in `STATUS.md` (`Modules: <slug1>, <slug2>, ...`) and point the user to `<repo>/.show-my-code/dashboard.html` to inspect every planned module map before approving `01-spec.md`.
  - If Playwright/Chromium setup is missing, ask before running setup or continue without blocking planning.
- **`without-codemap`:** do not read, create, or invoke `show-my-code` during planning or build.
- **Switching `Codemap` mid-initiative:** Requires explicit user approval; append a row to `Decisions` and update `Codemap:` in `STATUS.md`.

## Where Files Live

Resolve the initiative folder in this order and use the first that applies:

1. A line in the project's agent rules (`AGENTS.md`, `CLAUDE.md`, or similar) such as `Initiative artifacts: <path>`
2. A documented project convention for design docs (`docs/design/`, `rfcs/`, …) — inside a per-initiative subfolder
3. Default: `docs/initiatives/<initiative>/`

Rules:
- **`<initiative>` is a kebab-case slug** chosen once with the user and never renamed.
- **Fixed file names:** `STATUS.md`, `00-idea-refine.md`, `01-spec.md`, `02-constraints.md`, `03-test-scenario.md` (`with-scenario` track only), `04-plan.md` (always `04-plan.md` on both tracks).
- **Never create a competing source of truth.** Reuse existing project definitions of done, design-system rules, or issue trackers and link them from the stage file.

## STATUS.md — Progress That Survives the Session

Create it at the start of stage 1 and update it **before ending every reply that finished or changed a stage**.

```markdown
# Initiative: <name>

Slug: <initiative> · Workflow: frontend · Type: <feature | refactor> · Integration: <mock-only | api-integrated> · Track: <with-scenario | without-scenario> · Codemap: <with-codemap | without-codemap> · Modules: <module-slug(s) or single> · API docs: <path(s) | existing codebase (no contract change) | none (mock-only slicing)> · Started: <date> · Last updated: <date>

## Stage status

| # | Stage | File | Status | Approved on |
|---|---|---|---|---|
| 1–2 | Intent + idea | 00-idea-refine.md | approved | 2026-01-12 |
| 3 | Spec | 01-spec.md | awaiting approval | — |
| 4 | Constraints | 02-constraints.md | not started | — |
| 5 | Test scenario | 03-test-scenario.md | not started | — |
| 6 | Plan | 04-plan.md | not started | — |

Status values: `not started` · `in progress` · `awaiting approval` · `approved` · `needs re-check` · `skipped (reason)` · `not applicable (without-scenario track)`

## Decisions (append-only)

| Date | Decision | Why | Stage |
|---|---|---|---|

## Open questions
- <question or API doc gap> — blocks stage <n> / does not block

## Next step
<one sentence: what the next session should do first>
```

Rules:
- **`approved` only after an explicit yes** from the user.
- **Decisions are appended, never edited.** Supersede by adding a new row.
- **Changing an earlier stage** marks dependent downstream files `needs re-check`.

## Starting or Resuming

1. Look for existing `STATUS.md` files under the initiative folder. Resume if one matches; ask if several match; if none, agree on the slug and ask for any omitted setup parameters (`Type`, `Integration`, `Track`, `Codemap`) one at a time via the host agent's structured question tool, confirm the `API docs` value, create `STATUS.md`, and begin stage 1.
2. Read `STATUS.md` first, then only the stage files needed plus the recorded API doc `.json`/`.md` files when in stages 3–6. When exploring large frontend repos, follow the Token-Saver Tool Routing rules in the `context-engineering` skill if optional tools (`agy-fast`, `context-mode`, `rtk`) are available.
3. Do not relitigate settled decisions recorded in `STATUS.md`.
4. State current status in one line before working.

## Running a Stage & Asking Questions

- For each stage: load the stage skill, apply the frontend and static-API-docs rules above, draft the stage file first, present a concise **summary**, and ask for explicit approval through the host AI agent's structured question tool (for example, `AskUserQuestion` in Claude Code, `ask_question` in Antigravity/Gemini, or the equivalent interactive question tool in any other AI coding agent; plain-text one-at-a-time fallback if unavailable), best guess first as `(Recommended)`, in the user's language.
- Never write application code or install dependencies during planning; tool/dependency installs become tasks in `04-plan.md`.
- After every stage and at plan approval, end with a `text` continuation prompt:

````text
Continue the initiative "<initiative>" (Workflow: frontend, Type: <feature | refactor>, Integration: <mock-only | api-integrated>, Track: <with-scenario | without-scenario>, Codemap: <with-codemap | without-codemap>).
API docs (read-only, do not call/test APIs): <path(s) | existing codebase (no contract change) | none (mock-only slicing)>.
Read first: <initiative folder>/STATUS.md, then <latest stage file>.
Done: <what was just approved, one line>.
Next: <stage number and name>, using the `<stage-skill>` skill.
Rules: settled decisions in STATUS.md stay settled. Never call or test APIs manually; use the Postman .json / Markdown docs (or existing codebase contracts on unchanged refactors) only. Ask one question at a time via the host agent's structured question tool.
````

## After the Plan Is Approved

Set all active stages to `approved` (on `without-scenario`, stage 5 stays `not applicable (without-scenario track)`), write `Ready to build` under Next step, and hand off to `frontend-build-and-verify`. Do not start building unless the user explicitly says to.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "Let me curl or hit the endpoint once to verify the real JSON response" | Strictly forbidden. Read the Postman `.json` or `.md` doc; if unclear, ask the user in Open Questions. |
| "The Postman example looks incomplete, I'll test staging to be sure" | Probing live APIs violates the workflow boundary and risks mutating data or failing auth. Document the gap and ask the user. |
| "I'll add an API integration test task in `04-plan.md` just in case" | This workflow is frontend-only. Verification uses frontend gates and mocked/stubbed APIs, never API tests. |
| "I'll put UI state details only in chat instead of `01-spec.md`" | Chat gets compacted. Loading, empty, error, and contract mappings belong in `01-spec.md`. |
| "I'll skip reading the Postman collection and infer types from the UI form" | Inferring contracts causes runtime mismatches. Always derive DTOs and error shapes from the static docs. |
| "This dropdown/category list has no endpoint in the docs yet, I'll hardcode it in `api-integrated` mode" | Potentially dynamic data must never be silently hardcoded. Log it in Open Questions and ask the user whether an endpoint exists or if a static list is intentional. |

## Red Flags

- Any `curl`, `wget`, `fetch`, `Invoke-RestMethod`, Postman/Newman execution, or manual endpoint probe run during planning
- An API endpoint, payload field, or error shape invented without citation to the `.json`/`.md` doc
- `02-constraints.md`, `03-test-scenario.md`, or `04-plan.md` specifying live API tests or backend test suites
- Stage 3 (`01-spec.md`) written without recording the `API docs:` path(s) in `STATUS.md`
- Application code written or dependencies installed before `04-plan.md` is approved
- Silently guessing omitted setup parameters (`Type`, `Integration`, `Track`, `Codemap`) instead of asking one at a time via the host agent's structured question tool
- Asking all omitted setup parameters as a plain text batch when the host agent provides a structured question tool
- Potentially dynamic data (dropdown options, categories, counters, statuses) planned as hardcoded constants in `api-integrated` mode instead of logged in Open Questions
- A plan transitioning from `mock-only` to `api-integrated` missing an explicit task to remove production mock data
- Continuation prompt missing `Workflow: frontend`, `Type`, `Integration`, `Track`, `Codemap`, or `API docs`
- On `with-codemap` with 2+ modules: collapsing multiple modules into a single combined `codemap.json` instead of generating one blueprint per module under `.show-my-code/plans/<initiative>/<module-slug>/`

## Verification

- [ ] `STATUS.md` exists with `Workflow: frontend`, `Type`, `Integration`, `Track`, `Codemap`, `Modules`, and exact `API docs:` value
- [ ] On `with-codemap`, AS-IS maps were checked per module before stage 3 and TO-BE blueprint(s) were generated at `.show-my-code/plans/<initiative>/` (single module) or **one per module** at `.show-my-code/plans/<initiative>/<module-slug>/` (2+ modules, linked from `.show-my-code/dashboard.html`) for user visual verification at stage 3 (or setup-missing fallback recorded)
- [ ] Every setup parameter omitted from the user's prompt was confirmed via the host agent's structured question tool (or plain-text one-at-a-time fallback if unavailable)
- [ ] On `api-integrated`: all API endpoints, DTOs, and error shapes in `01-spec.md` trace strictly to Postman `.json`/`.md` docs (or `existing codebase (no contract change)` on `Type: refactor`), and **Dynamic API Data** is separated from **Pure UI Constants** (and transitions from `mock-only` to `api-integrated` include a task to remove production mocks)
- [ ] Zero manual API calls, HTTP probes, or API test runs were executed during planning
- [ ] Unresolved API doc gaps were logged in `STATUS.md` Open Questions and resolved with the user, never guessed by probing
- [ ] `02-constraints.md` and `04-plan.md` define frontend-only gates and mocked/stubbed tests with zero API tests
- [ ] Every active stage has explicit user approval in `STATUS.md` (and stage 5 is `not applicable (without-scenario track)` if omitted)
- [ ] Each stage closed with a `text` continuation prompt and no code was written before plan approval
