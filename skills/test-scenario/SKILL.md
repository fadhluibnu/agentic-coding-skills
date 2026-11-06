---
name: test-scenario
description: Turns a spec's success criteria into a concrete, repeatable live test scenario document — numbered steps, expected results, invisible checks (network, console, data), mandatory reload, interrupt and error variants, pass/fail rules, cleanup, and an empty results table — written before the code and run live at the end of the build. Use after the spec and constraints exist and before the task plan, when the user writes their own test cases and wants them run live, or when a bug is reported as a sequence of clicks.
---

# Test Scenario

## Overview

Unit tests prove that parts work. A **live scenario** proves that the thing the user asked for works the way the user will use it: real browser or real API calls, real reloads, real errors. Writing it *before* the code turns the spec's success criteria into something concrete and runnable, so "done" stops being an opinion.

The scenario is a document any agent can re-run. It is executed at the end of the build, its results are written back into the same file, failures are analysed and fixed, and the same scenario is run again as proof. The user sees the proof.

This is stage 5 of the `define-and-plan` chain, after the spec (it needs the S-numbered criteria) and the constraints, before the plan (so the plan includes tasks to make it pass).

## When to Use

- The `define-and-plan` chain has reached stage 5
- The user hands over written test cases ("test case: 1… 2… 3…") and wants them run live — those cases are the raw material; keep their steps and wording
- A bug is reported as a sequence of steps or clicks
- The change has user-visible or API-visible behavior

**When NOT to use:**

- Pure refactors with no behavior change — rely on existing tests
- Libraries and tools with no interface a live run can drive — write the scenario against the public API or CLI instead of a UI, and say so
- One-line fixes whose proof is a single unit test

## Where the Output Goes

`03-test-scenario.md` in the initiative folder (see `define-and-plan`), or `docs/test-scenarios/<name>.md` when used standalone. One file; the "Results" section stays empty until the scenario is run.

## Required Contents (fixed order)

### 1. Goal and pass criteria

Copy the spec's success criteria this scenario tests (S1…Sn), word for word. Every step below must trace to one of them; a criterion with no step is untested, and a step with no criterion is scope creep.

### 2. Prerequisites

- **Services that must be running** — list them with their addresses, and how to check (a port probe, a health URL). **The agent never starts or stops the user's servers.** If one is down or stale, report evidence (process start time vs. the file's modified time) and ask the user to restart.
- **Account and session** — which test account, and whose session is already logged in. Check who owns the browser session before assuming (read the page text); never guess, never type passwords. If switching accounts is required, ask.
- **Test data** — fictional, and labelled so (`FICTIONAL DATA FOR SYSTEM TEST`). **Never use the user's real projects or documents.** Make new ones with an obvious prefix (`Test <initiative> …`) and record their ids for cleanup.
- **Cost** — mark every step that calls a paid model or external service with `[AI]` (or `[$]`) and give the expected duration; total them.

### 3. Numbered steps

A table, one click or input per row:

| # | Action | Expected result (visible) | Invisible checks | Evidence | Criterion |
|---|---|---|---|---|---|
| 1 | Open `/projects/new` | URL is exactly `/projects/new`; form with 3 fields visible | Network: no 4xx/5xx; console clean | screenshot | S1 |

- **Expected results are checkable**: the exact URL, the active tab, the text or button that must appear.
- **Invisible checks** are what the eye misses: the network requests and their statuses, console errors, and the state in the API or database.

### 4. Mandatory variants

Add rows (or a second table) for each. Skip one only if it genuinely does not apply, and say why.

- **(a) Reload at every important step** — state must survive.
- **(b) Back button, and opening the page directly by URL** — no dependence on the click path.
- **(c) Opening a locked or gated step directly by URL** — it must stay locked, with a clear message.
- **(d) Interrupt during long-running work** — reload, close the tab, or restart the service while it runs, then return. Nothing may be left in a stuck "running" state.
- **(e) Double-click and repeated actions** — one action must not run twice.
- **(f) Error paths** (401 / 403 / 409 / 422 / 500) — the user must never see a raw error.
- **(g) Other roles, locales, or products** that share the code.
- **(h) Two-origin topology** — if the feature uses relative URLs, cookies, SSE, or WebSockets to an API, run it with the page and the API on **different origins** and local proxy rewrites turned off. Same-site names such as `app.localtest.me` + `api.localtest.me` work; `*.localhost` names are treated as different sites by browsers. A relative URL that is fine behind a dev proxy breaks in a real deployment, and local runs alone never catch it.

### 5. Pass / fail rules

Yes or no per step — never "roughly". Defaults:

- Console: zero errors matching `Hydration|Uncaught|Maximum update depth` (adapt the pattern to the stack)
- Network: no unexpected 4xx/5xx
- Visible: the screenshot shows what the DOM claims — look at the screen, not only the markup (an element that passes every check can still sit on top of everything else)

### 6. Cleanup

Everything the scenario created, named with its prefix and id, and how it is removed. What cannot be removed is listed.

### 7. Results (filled in when run)

```markdown
## Results
Run date: · Code state (commit / branch): · Live AI/paid calls used:

| # | Pass / Fail | Evidence | Notes |
|---|---|---|---|
```

Leave it empty at definition time.

## Running the Scenario

At the end of the build, follow the steps exactly, record each result in section 7, then analyse failures.

Practical rules (details and tool-specific tips: [references/browser-automation-notes.md](references/browser-automation-notes.md)):

- **Start recording the network and console before the action**, then act, then read — recorders only capture from the first call onward.
- **Select elements by reference or role, not coordinates** — layouts shift when banners appear.
- **Long operations: poll the API in a foreground loop**; do not wait with repeated screenshots.
- **Do not press buttons that open native browser dialogs** (`alert` / `confirm`) without warning the user first — they block the automation.
- After moving or adding elements, **take a screenshot**, not just a DOM read.

## Findings Format

After a live run, add to the same file numbered findings **F1…Fn**:

- **Symptom** — what was seen
- **Evidence** — request / response / data
- **Root cause** — file:line
- **User impact** — one sentence

Separate **bugs** (wrong behavior) from **UX** (correct but confusing) from **noise** (logs or errors that are not a user problem). Fix, then re-run the *same* scenario and record it as the proof.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The unit tests pass, a live run is redundant" | Unit tests pass while the page 404s its own API behind a different origin. Only a live run sees what the user sees. |
| "I'll write the scenario after the code" | Then it describes what was built, not what was asked. Written first, it is the target. |
| "The happy path is enough" | Reload, back, double-click, and error paths are where real users break things. |
| "I'll use the user's real project, it's faster" | Test data pollution is a trust failure. Make a labelled dummy and clean it up. |
| "I'll restart the server myself, it's just a flag" | Not your process. Report the evidence, ask the user. |
| "Looking at the DOM is the same as looking at the page" | The DOM passes while the layout is broken. Take the screenshot. |

## Red Flags

- A step with no criterion id, or a criterion with no step
- Only the happy path; no reload, interrupt, or error variants
- The user's own real data touched
- Expected results like "works", "looks right", "loads"
- The agent started, stopped, or restarted a server it did not start
- A scenario written after the code exists
- The Results section filled in at definition time
- Native-dialog buttons pressed with no warning to the user

## Verification

- [ ] Every step is traceable to an S-number from the spec, and every S-number has at least one step
- [ ] Each step has a yes/no expected result and its invisible checks
- [ ] Reload, back/direct-URL, interrupt, double-action, and error variants are present or marked not-applicable with a reason
- [ ] The two-origin variant is present when relative URLs, cookies, SSE, or WebSockets are involved
- [ ] Test data is fictional, labelled, prefixed, and has a cleanup entry
- [ ] Paid or slow steps are marked, with total expected cost and duration
- [ ] The Results section is present and empty
- [ ] If the user supplied their own cases, their steps and wording are preserved
- [ ] The user approved the scenario; `STATUS.md` shows stage 5 approved
