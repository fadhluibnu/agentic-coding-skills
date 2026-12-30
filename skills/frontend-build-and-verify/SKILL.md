---
name: frontend-build-and-verify
description: Runs a frontend-optimized Build & Verify workflow for an approved feature or refactor plan — supporting mock-only UI slicing or api-integrated wiring from Postman .json or Markdown .md docs (or existing contracts on refactors) with zero leftover production mock data, zero hardcoded dynamic data, mocked test boundaries, and strictly zero API testing. Use when building from an approved frontend-define-and-plan plan, resuming a half-built frontend initiative, or implementing planned UI tasks where API testing is forbidden.
---

# Frontend Build and Verify

## Overview

A frontend-optimized conductor paired with `frontend-define-and-plan`, built alongside (without modifying) `build-and-verify`. It turns an approved `04-plan.md` into verified frontend code one task at a time: loading `frontend-ui-engineering` and frontend-relevant skills as needed, following the recorded `Type` (`feature` or `refactor`), `Integration` (`mock-only` or `api-integrated`), `Track` (`with-scenario` or `without-scenario`), and `Codemap` (`with-codemap` or `without-codemap`) in `STATUS.md`, and enforcing **zero API testing of any kind**.

## When to Use

- `04-plan.md` from `frontend-define-and-plan` is approved and the user says to build
- Resuming a half-built frontend initiative (`Workflow: frontend` in `STATUS.md`)
- Implementing any multi-task frontend plan where API contracts come from static `.json`/`.md` docs and API testing is prohibited

**When NOT to use:**

- Backend API or server-side database work (use `build-and-verify`)
- No approved plan yet — run `frontend-define-and-plan` first, or ask the user whether to skip planning
- A single obvious one-line CSS or copy fix
- Non-interactive contexts blocked on an unresolved user decision

## Hard Rule: Zero API Testing

This rule overrides any generic testing advice during this workflow:

1. **Never write or run any API tests.** Do not create or execute backend endpoint tests, live API integration tests, contract tests against real servers, Supertest/Newman/Postman runners, or `curl`/`wget`/`fetch`/`Invoke-RestMethod` probes.
2. **Mock or stub every API boundary.** All unit, hook, state, component, and UI scenario tests must mock/stub HTTP responses (e.g., unit test mocks, local test fixtures, or mock adapters) using **only** the request, response, and error shapes documented in the Postman `.json` or Markdown `.md` files listed in `STATUS.md`.
3. **Never probe live endpoints to resolve ambiguity.** If coding reveals a missing field, status code, or unclear schema in the `.json`/`.md` docs, **stop and ask the user** via the host AI agent's structured question tool — never hit a local, staging, or production API to inspect the payload.

## Integration Mode Rules (`mock-only` vs `api-integrated`)

Follow the `Type:` and `Integration:` fields recorded in `STATUS.md`:

- **`Type: refactor` with `API docs: existing codebase (no contract change)`:** preserve existing API calls, request/response types, and observable behavior with zero regression, keep test mocks strictly inside test files, and load `code-simplification` alongside `frontend-ui-engineering` as appropriate (still enforcing strictly zero API testing).

- **`mock-only` (UI slicing with mock data):**
  - Make **zero HTTP/API client calls** to backend endpoints.
  - Keep mock data/fixtures behind a thin data or hook abstraction so future API wiring never requires rewriting UI components.
  - Still implement and verify all UI states (`loading`, `empty`, `error`, `success`) via controllable mock states.
- **`api-integrated` (wired from static API docs — strict production cleanliness):**
  - **Zero mock data in production code:** mocks/stubs belong **exclusively** in test files (`*.test.*`, `*.spec.*`, test fixtures/mocks). Never leave mock imports, dummy fallbacks (`?? MOCK_*`), seed arrays, or `useMock` flags in components, hooks, stores, or services.
  - **Zero hardcoded dynamic data:** never hardcode arrays or objects for data that comes from or is potentially dynamic in the API (dropdown/select options, categories, list items, stats/counters, user profile, roles/permissions, statuses). If an endpoint is missing from the `.json`/`.md` docs, **stop and ask the user** — never substitute static data.
  - **Diff audit:** before closing every task and during Final Verification, inspect production files/diff to confirm zero leftover mock data and zero hardcoded potentially-dynamic data.

## Before the First Task

1. **Read, in this order:** `STATUS.md` (note `Type`, `Integration`, `Track`, `Codemap`, and `API docs`), `04-plan.md`, `02-constraints.md`, the documented API files (`.json`/`.md`) referenced in `STATUS.md` (when present), and—if `Track: with-scenario`—`03-test-scenario.md`. Read the `01-spec.md` section cited by a task when you reach that task.
2. **Check frontend baseline gates.** Run the project's fast and task-level frontend checks (typecheck, lint, unit/component tests, build) on the untouched tree. Report any red baseline before building.
3. **Settle the commit policy once.** Ask via the host AI agent's structured question tool (e.g., `AskUserQuestion` in Claude Code, `ask_question` in Antigravity/Gemini, or the equivalent interactive question tool; plain-text fallback if unavailable) whether you commit per task or the user commits themselves, and record it in `STATUS.md`. Never skip hooks.
4. **Add the Build progress section** to `STATUS.md`:

```markdown
## Build progress

Commit policy: <user commits | agent commits per task>
Current task: <n>

| Task | Title | Tier | Status | Review | Notes |
|---|---|---|---|---|---|
| 1 | Typed API DTOs & client | 1 | done | unit/typecheck green, 10/10 mutants | mocked from postman json |
| 2 | Checkout form UI | 1 | in progress | | |

Scenario: not run · Codemap: pending · Findings: — · Cleanup: pending   <!-- or "Scenario: n/a (without-scenario track)" / "Codemap: n/a (without-codemap)" -->
```

## The Task Loop

For each task, in plan order, one at a time:

1. **Announce it:** task number, title, S-criteria satisfied, review tier, and any **Needs approval** item (wait for approval before starting those).
2. **Load the right skills for the moment** (table below) — do not load all skills up front.
3. **Build in thin frontend slices:** write failing unit/component test (with mocked API data), implement, run fast frontend gates, repeat — using `incremental-implementation` and `test-driven-development` (strictly without API tests).
4. **Run frontend gates** from `02-constraints.md` (typecheck, lint, mocked component/unit tests, build). **Never weaken the bar** (no new suppressions, skipped tests, or lowered thresholds).
5. **Review at the task's tier** with `tiered-review`. Never downgrade a tier without explicit user permission. On `api-integrated`, also run the production mock/hardcoded-data diff audit before closing the task.
6. **Close the task:** tick it in `04-plan.md`, update `Build progress` in `STATUS.md`, apply commit policy.
7. **Stop at every checkpoint** to report verified evidence and wait for the user's go.
8. **End the reply** with the `text` continuation prompt.

## Which Skills, When

| Moment | Load |
|---|---|
| Every task that writes code | `incremental-implementation`, `test-driven-development` *(unit/component tests with mocked APIs only — zero API tests)* |
| Any UI, component, page, layout, form, or client-state task | `frontend-ui-engineering` |
| Typed API client, DTO types, response mappers, or module contracts from Postman `.json`/`.md` | `api-and-interface-design` |
| Start of a task in unfamiliar code, when output quality drops, or to apply Token-Saver Tool Routing (`agy-fast`, `context-mode`, `rtk` when available) | `context-engineering` |
| Using a frontend framework or library API you're not certain of | `source-driven-development` |
| Broken UI state, failing test, or build/type error | `debugging-and-error-recovery` *(only then)* |
| Working code that is overly complex | `code-simplification` *(after green only)* |
| Auth guards, token handling, XSS/sanitization, untrusted user input, or Tier 2 task | `security-and-hardening` |
| Bundle size, rendering, or Core Web Vitals budget in `02-constraints.md` | `performance-optimization` |
| Reviewing a finished task | `tiered-review` *(loads `code-review-and-quality` and, at Tier 2, `doubt-driven-development`)* |
| Refreshing overview or per-module maps (`Codemap: with-codemap`) | `show-my-code` *(read-only, `--no-video` default, zero API testing)* |

## UI Work & Visual Verification

- Verify all documented UI states using mocked/stubbed responses from the `.json`/`.md` docs: **loading**, **empty**, **success**, **validation error**, and **API error** states.
- When UI is ready for review, tell the user **specifically what to inspect** (routes, states, edge cases, responsive breakpoints) alongside green gates and clean console output.

## When Reality Disagrees With the Plan

- **API doc gap discovered mid-task:** stop and ask the user via the host AI agent's structured question tool (plain-text fallback if unavailable); update `01-spec.md` / `Open questions` if needed. Never probe any live endpoint to inspect data.
- **Missing prerequisite task:** add it to `04-plan.md` with acceptance criteria and tier, inform the user, and proceed in order.
- **Task grows past ~5 files or splits into two concerns:** stop and split it.
- **Ask-first boundary** (new npm dependency, config/CI change): stop and ask before making the change.

## Finishing: Final Verification

Follow the track recorded in `STATUS.md`:

### On the `with-scenario` track (UI-only scenario with mocked/stubbed APIs)

1. **Run `03-test-scenario.md` at the UI layer only**, using mocked/stubbed API data (never calling real APIs), following `test-scenario` rules.
2. **Write results** into `03-test-scenario.md`, log any failures as numbered findings F1…Fn, fix, and **re-run the scenario** as proof.
3. **Run full frontend gates** from `02-constraints.md` (typecheck, lint, unit/component tests, production build).
4. **If `Integration: api-integrated`**, run a final production-code audit confirming zero leftover mock imports, fallback dummy data, `useMock` flags, or hardcoded potentially-dynamic data remain outside test files.
5. **If `Codemap: with-codemap`**, refresh **each affected module individually** (from `STATUS.md` `Modules:` and the changed diff) using the `show-my-code` skill (Single Module Mode per `<module-slug>` with `--repo "<repo>/<module-dir>" --no-video` writing to `.show-my-code/modules/<module-slug>/`, keeping `nodes[].apis` from static `.json`/`.md` docs and `nodes[].functions` including `participants`/`sequence` with `why`/`input`/`output` up to date — **never** combine multiple modules into one `codemap.json`; use Batch Mode if 5+ modules changed; run Overview Mode only if top-level domains/flows changed). Update `.show-my-code/modules/INDEX.md` for every refreshed module and verify `<repo>/.show-my-code/dashboard.html` updated. Record `Codemap: updated (modules: <slug1>, <slug2>, ...; dashboard.html)` (or `Codemap: skipped (<reason>)` if setup is missing—never fail verification for missing Chromium).
6. **Clean up** temporary test fixtures/data, show `S1…Sn` → task → scenario step traceability, set `Scenario: passed`, and write `Verified — ready for the user's release decision` in `STATUS.md`.

### On the `without-scenario` track (frontend gates and traceability)

1. **Run full frontend gates** from `02-constraints.md` on the final tree (typecheck, lint, unit/component tests with mocked APIs, production build).
2. **If `Integration: api-integrated`**, run a final production-code audit confirming zero leftover mock imports, fallback dummy data, `useMock` flags, or hardcoded potentially-dynamic data remain outside test files.
3. **Confirm every task's tier review is closed** and all acceptance criteria pass.
4. **Show traceability:** each `S1…Sn` → the task that built it → the unit/component test or gate evidence that proved it.
5. **If `Codemap: with-codemap`**, refresh **each affected module individually** (from `STATUS.md` `Modules:` and the changed diff) using the `show-my-code` skill (Single Module Mode per `<module-slug>` with `--repo "<repo>/<module-dir>" --no-video` writing to `.show-my-code/modules/<module-slug>/`, keeping `nodes[].apis` from static `.json`/`.md` docs and `nodes[].functions` including `participants`/`sequence` with `why`/`input`/`output` up to date — **never** combine multiple modules into one `codemap.json`; use Batch Mode if 5+ modules changed; run Overview Mode only if top-level domains/flows changed). Update `.show-my-code/modules/INDEX.md` for every refreshed module and verify `<repo>/.show-my-code/dashboard.html` updated. Record `Codemap: updated (modules: <slug1>, <slug2>, ...; dashboard.html)` (or `Codemap: skipped (<reason>)` if setup is missing).
6. Keep `Scenario: n/a (without-scenario track)` and write `Verified — ready for the user's release decision` in `STATUS.md`.

Never deploy or push on your own.

## The Continuation Prompt

Close every task or checkpoint reply with a `text` block:

````text
Continue the initiative "<initiative>" — Frontend Build & Verify (Type: <feature | refactor>, Integration: <mock-only | api-integrated>, Track: <with-scenario | without-scenario>, Codemap: <with-codemap | without-codemap>).
API docs (read-only, zero API testing): <path(s) | existing codebase (no contract change) | none (mock-only slicing)>.
Read first: <folder>/STATUS.md (Build progress), then 04-plan.md.
Done: Task <n> (<title>), Tier <t>, verified: <one-line frontend gate/mock test evidence>.
Next: Task <n+1> (<title>), Tier <t>. [Needs approval: <ask-first item>]
Rules: settled decisions in STATUS.md stay settled. Mock all APIs from the Postman .json / Markdown docs (or existing codebase contracts on unchanged refactors); write and run zero API tests. Ask one question at a time via the host agent's structured question tool.
````

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll add one real API integration test to make sure the endpoint works" | Forbidden. Mock from the Postman `.json`/`.md` docs; zero API tests are allowed in this workflow. |
| "I'll hit the dev API with `curl` to double-check a response field" | Never probe APIs. Check the static `.json`/`.md` docs or stop and ask the user. |
| "The component test doesn't need mocks, I'll let `fetch` hit localhost" | Unmocked network calls in tests are fragile and violate the zero-API-testing rule. Always mock/stub. |
| "I'll skip `frontend-ui-engineering` for this simple form" | Forms have validation, focus, error, and a11y edge cases. Load it for every UI task. |
| "Gates are green, I'll skip tier review" | The plan's tier review catches logic and state defects that lint/build cannot see. |
| "I'll keep `?? MOCK_DATA` as a safety fallback in the `api-integrated` hook" | Leftover fallbacks hide broken integrations and pollute production bundles. Mocks belong only in test files; surface API errors via real error states. |
| "There's no endpoint in the Postman doc for this dropdown list, so I'll hardcode the options" | Potentially dynamic data must never be silently hardcoded in `api-integrated` mode. Stop and ask the user. |

## Red Flags

- Any API test file, live endpoint call, `curl`/`fetch` probe, or Newman/Postman execution in tests or terminal commands
- Unmocked network requests inside unit, component, or UI scenario tests
- Invented DTO fields or error payloads not traced to the Postman `.json` or Markdown `.md` docs
- In `api-integrated` mode: leftover mock imports, dummy fallbacks (`?? MOCK_*`), `useMock` flags, or hardcoded potentially-dynamic data (dropdowns, categories, counters, profiles) inside production code
- All skills loaded at once instead of by moment
- Suppressed lint/type errors, skipped tests, or lowered thresholds
- Passing a checkpoint or lowering a tier without explicit user approval
- On `with-codemap` with 2+ changed modules: merging multiple modules into one `codemap.json` instead of refreshing each `.show-my-code/modules/<module-slug>/` individually

## Verification

- [ ] Every task is ticked in `04-plan.md` and recorded in `STATUS.md` Build progress with tier and review result
- [ ] Zero API tests exist or were run, and zero manual API calls/probes were executed
- [ ] All typed API clients, DTOs, and test mocks match the Postman `.json` or Markdown `.md` docs recorded in `STATUS.md` (or clean mock-data abstractions on `mock-only`)
- [ ] On `api-integrated`: production code contains zero leftover mock data, dummy fallbacks, `useMock` flags, or hardcoded potentially-dynamic data (mocks exist only in test files)
- [ ] All frontend gates from `02-constraints.md` pass without weakened thresholds or new suppressions
- [ ] Every checkpoint was approved by the user before proceeding
- [ ] Final verification matches the recorded track (`with-scenario` UI scenario re-run with mocked APIs, or `without-scenario` full frontend gates)
- [ ] On `with-codemap`: **every** affected module's map (`.show-my-code/modules/<module-slug>/`), `modules/INDEX.md`, and `dashboard.html` were refreshed individually (or skipped with reason recorded). On `without-codemap`: `Codemap: n/a (without-codemap)` kept in `STATUS.md`
- [ ] Every `S1…Sn` criterion traces to a task and frontend test/gate evidence
- [ ] `STATUS.md` ends at `Verified — ready for the user's release decision`
