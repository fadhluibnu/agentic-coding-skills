---
name: build-and-verify
description: Runs the Build & Verify phase for an approved plan — one task at a time in thin slices, loading the right skills for each kind of work instead of all at once, reviewing each task at the tier the plan assigned, running the live test scenario at the end, and recording progress in STATUS.md so any session can resume. Use when a plan from the define-and-plan workflow is approved and the user says to build, when resuming a half-built initiative, or when implementing any multi-task change that already has a written plan.
---

# Build and Verify

## Overview

The Define & Planning phase ended with an approved `04-plan.md`: tasks with acceptance criteria, a review tier each, and checkpoints. This skill turns that plan into working, **verified** software without losing the thread — one task at a time, the right skills for the right moment, review depth matched to risk, and progress written to disk.

It is a conductor, like `define-and-plan`. It does not replace the skills it routes to; it says which one to load when, what "done" means for a task, and what to record.

## When to Use

- `04-plan.md` is approved (see `STATUS.md`) and the user has said to build
- A half-built initiative needs to be resumed in a new session
- Any change of several tasks that already has a written plan

**When NOT to use:**

- No approved plan yet — go back to `define-and-plan`, or ask the user whether to skip planning for this change (and record the answer)
- A single obvious fix — just make it, with the project's gates
- Documentation-only work — none of this chain applies; run the project's doc checks
- Non-interactive contexts where a task needs a decision only the user can make — stop and report the blocker

## Before the First Task

1. **Read, in this order:** `STATUS.md` (note `Track` and `Codemap`), `04-plan.md`, `02-constraints.md`, and—if `STATUS.md` shows `Track: with-scenario`—`03-test-scenario.md`. Read the spec section a task cites when you reach that task — not the whole spec up front.
2. **Check the gates run.** Run the project's fast and task-level checks once on the untouched tree. A red start is a finding to report, not something to build on.
3. **Settle the commit policy once.** Ask whether you commit per task, or the user commits themselves, and record the answer in `STATUS.md`. Never commit or push on your own initiative when the user prefers to do it. Never skip hooks.
4. **Add the Build progress section** to `STATUS.md`:

```markdown
## Build progress

Commit policy: <user commits | agent commits per task>
Current task: <n>

| Task | Title | Tier | Status | Review | Notes |
|---|---|---|---|---|---|
| 1 | Create account | 1 | done | smoke clean, 12/12 mutants | |
| 2 | Log in | 2b | in review | cycle 1 | 2 findings open |
| 3 | Task list | 1 | not started | | |

Scenario: not run · Codemap: pending · Findings: — · Cleanup: pending   <!-- or "Scenario: n/a (without-scenario track)" / "Codemap: n/a (without-codemap)" -->
```

## The Task Loop

For each task, in plan order (dependencies first), one at a time:

1. **Announce it:** number, title, the S-criteria it satisfies, its tier, anything flagged **Needs approval** — which you do not start until the user agrees.
2. **Load the skills for this kind of work** (table below).
3. **Build in thin slices:** write the failing test, make it pass, run the checks, repeat — `incremental-implementation` and `test-driven-development`. Keep each slice shippable and the build green.
4. **Run the gates.** The checks recorded in `02-constraints.md` (fast after every slice, task-level at the end). **Never weaken the bar to get green** — no new suppressions, skipped tests, stripped assertions, or edited thresholds. If a check seems wrong, say so and let the user decide.
5. **Review at the task's tier** with `tiered-review`. Don't downgrade it; raise it if the task turned out riskier.
6. **Close the task:** tick it in `04-plan.md`, update the Build progress row, apply the commit policy.
7. **At a plan checkpoint, stop.** Report what's verified, show evidence, and wait for the user's go.
8. **End the reply** with the continuation prompt (below).

## Which Skills, When

Load by the kind of work, not all at once. A skill that isn't relevant to the task in front of you only spends context.

| Moment | Load |
|---|---|
| Every task that writes code | `incremental-implementation`, `test-driven-development` |
| Start of a task in unfamiliar code, when output quality drops, or to apply Token-Saver Tool Routing (`agy-fast`, `context-mode`, `rtk` when available) | `context-engineering` |
| Using a framework or library API you're not certain of | `source-driven-development` |
| Designing an API, module boundary, or type contract | `api-and-interface-design` |
| Building or changing UI | `frontend-ui-engineering` |
| Something is broken, a test fails, or behavior surprises you | `debugging-and-error-recovery` (only then) |
| Code works but is more complicated than it should be | `code-simplification` (after green, never mixed with a feature change) |
| Untrusted input, auth, secrets, uploads, or any Tier 2 task | `security-and-hardening` |
| `02-constraints.md` has a performance budget, or a measured regression | `performance-optimization` |
| Reviewing a finished task | `tiered-review`, which in turn loads `code-review-and-quality` and, at Tier 2, `doubt-driven-development` |
| Refreshing overview or per-module maps (`Codemap: with-codemap`) | `show-my-code` *(read-only, `--no-video` default)* |

## When Reality Disagrees With the Plan

- **A new task appears** (a missing dependency, a prerequisite): add it to `04-plan.md` with acceptance criteria and a tier, tell the user, and continue. Don't smuggle it into another task.
- **The spec turns out to be wrong or incomplete:** update `01-spec.md` first, log the decision in `STATUS.md`, mark downstream stage files `needs re-check`, and tell the user — then build.
- **A task grows past its size** (more than ~5 files, or "and" in the title): stop and split it.
- **An ask-first boundary** from the spec (new dependency, schema change, CI change): stop and ask, even if it blocks the task.
- **Never silently expand scope.** Work not in the plan or spec waits for a decision.

## UI Work

When a screen or behavior is ready for the user's eyes, tell them **what is ready and what to look at** ("the settings page is ready; check the empty state and the error state after pressing Save twice"). Don't ask them to check something without saying what. Visual correctness is theirs to confirm; your part is gates green, console clean, and a screenshot of what you changed.

## Finishing: Final Verification

When all tasks are done and their reviews closed, follow the branch recorded in `STATUS.md`:

### On the `with-scenario` track (live scenario)

1. **Run `03-test-scenario.md` live**, step by step, with the `test-scenario` skill's rules (recording before acting, cleaning up after).
2. **Write the results** into the Results section of that file: pass/fail, evidence, notes, the code state, and live calls used.
3. **Analyze failures** as numbered findings F1…Fn — bug, UX, or noise — with evidence and root cause.
4. **Fix, then run the same scenario again** and record that run as the proof. A fix without a re-run is a claim, not evidence.
5. **Run the full checks** (the task-level and full commands from `02-constraints.md`).
6. **Clean up** the test data the scenario created.
7. **Show traceability:** each success criterion S1…Sn → the task that built it → the scenario step that proved it.
8. If `Codemap: with-codemap`, refresh **each affected module individually** (from `STATUS.md` `Modules:` and the changed diff) using the `show-my-code` skill (Single Module Mode per `<module-slug>` with `--repo "<repo>/<module-dir>" --no-video` writing to `.show-my-code/modules/<module-slug>/`, keeping `nodes[].apis` and `nodes[].functions` including `participants`/`sequence` with `why`/`input`/`output` up to date — **never** combine multiple modules into one `codemap.json`; use Batch Mode if 5+ modules changed; run Overview Mode only if top-level domains/flows changed). Update `.show-my-code/modules/INDEX.md` for every refreshed module and verify `<repo>/.show-my-code/dashboard.html` updated. Record `Codemap: updated (modules: <slug1>, <slug2>, ...; dashboard.html)` (or `Codemap: skipped (<reason>)` if setup is missing—never fail the build verification for missing Chromium).
9. Set `Scenario: passed` and a final line in `STATUS.md`: `Verified — ready for the user's release decision`. Deploying or releasing is the user's call, not a step you take on your own.

### On the `without-scenario` track (gates and traceability)

1. **Run the full verification checks** from `02-constraints.md` on the final tree.
2. **Confirm every task's tier review is closed** and all acceptance criteria pass.
3. **Show traceability:** each success criterion S1…Sn → the task that built it → the automated test or gate evidence that proved it.
4. If `Codemap: with-codemap`, refresh **each affected module individually** (from `STATUS.md` `Modules:` and the changed diff) using the `show-my-code` skill (Single Module Mode per `<module-slug>` with `--repo "<repo>/<module-dir>" --no-video` writing to `.show-my-code/modules/<module-slug>/`, keeping `nodes[].apis` and `nodes[].functions` including `participants`/`sequence` with `why`/`input`/`output` up to date — **never** combine multiple modules into one `codemap.json`; use Batch Mode if 5+ modules changed; run Overview Mode only if top-level domains/flows changed). Update `.show-my-code/modules/INDEX.md` for every refreshed module and verify `<repo>/.show-my-code/dashboard.html` updated. Record `Codemap: updated (modules: <slug1>, <slug2>, ...; dashboard.html)` (or `Codemap: skipped (<reason>)` if setup is missing).
5. Keep `Scenario: n/a (without-scenario track)` and write the final line in `STATUS.md`: `Verified — ready for the user's release decision`. Deploying or releasing is the user's call, not a step you take on your own.

## The Continuation Prompt

After any reply that finishes a task or stops at a checkpoint, close with a copy-paste block for a new session, fenced as `text` (not `bash` — it is a prompt):

````text
Continue the initiative "<initiative>" — Build & Verify (Track: <with-scenario | without-scenario>, Codemap: <with-codemap | without-codemap>).
Read first: <folder>/STATUS.md (Build progress), then 04-plan.md.
Done: Task <n> (<title>), Tier <t>, verified: <one-line evidence>.
Next: Task <n+1> (<title>), Tier <t>. [Needs approval: <ask-first item>]  
Rules: settled decisions in STATUS.md stay settled. Investigate the code before changing it.
Ask me through the question tool, one question at a time.
````

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll load every skill up front to be safe" | Most are irrelevant to the task at hand and just eat context. Load by moment. |
| "Tests are green, I'll skip the tier review" | The tier was approved with the plan. Green tests are the gates; the tier is what the gates can't see. |
| "The check is flaky, I'll skip it this once" | The bar quietly lowers. Report it and let the user decide. |
| "I'll fold this extra fix into the current task" | Unplanned work hides in diffs and escapes its tier. Add a task. |
| "The scenario passed before the fix, no need to re-run" | The fix could have broken it. The re-run is the proof. |
| "I'll update STATUS.md when I'm done" | Sessions die mid-task. Update it as you close each task. |
| "Everything's green, I'll push/deploy" | Release is the user's decision. Report verified and stop. |

## Red Flags

- Building before the plan is approved, or a task started without announcing its tier
- All twelve build skills loaded at the start
- A threshold, test, or suppression changed to turn a check green
- Two tasks mixed in one diff, or work outside the plan
- A task closed with no tier report, or a tier lowered without the user's recorded permission
- Commits or pushes the user didn't ask for; hooks skipped
- Scenario results written without evidence, or "passed" without a re-run after fixes
- `STATUS.md` or `04-plan.md` out of date with the code
- Passing a checkpoint without the user's go
- On `with-codemap` with 2+ changed modules: merging multiple modules into one `codemap.json` instead of refreshing each `.show-my-code/modules/<module-slug>/` individually

## Verification

- [ ] Every task is ticked in `04-plan.md` and recorded in Build progress with its tier and review result
- [ ] The gates from `02-constraints.md` pass, and no bar was weakened (check the diff for suppressions, skipped tests, edited thresholds)
- [ ] Every Tier 2 task had an independent review; every Tier 0–1 task had its checks
- [ ] Every checkpoint was reported and approved before moving on
- [ ] On `with-scenario`: the live scenario ran, results and findings are written in `03-test-scenario.md`, fixes were re-verified by a second run, and test data was cleaned up. On `without-scenario`: the full verification checks from `02-constraints.md` passed on the final tree
- [ ] Every success criterion traces to a task and to scenario evidence (on `with-scenario`) or automated test/gate evidence (on `without-scenario`)
- [ ] On `with-codemap`: **every** affected module's map (`.show-my-code/modules/<module-slug>/`), `modules/INDEX.md`, and `dashboard.html` were refreshed individually (or skipped with reason recorded). On `without-codemap`: `Codemap: n/a (without-codemap)` kept in `STATUS.md`
- [ ] Commit policy was followed; nothing was released by you
- [ ] `STATUS.md` ends at `Verified — ready for the user's release decision`
