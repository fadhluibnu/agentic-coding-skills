---
name: tiered-review
description: Executes the review tier assigned to each task in the plan — gates and a self-read for Tier 0, invariant tests plus hand-written mutation plus a live smoke run for Tier 1, and an independent fresh-context reviewer that tries to break the change for Tier 2 — and tells you when a tier must be raised. Use when a task is finished and needs review, when deciding whether a change deserves an independent reviewer, when a tier may need raising, or when tests pass but you suspect they could not fail.
---

# Tiered Review

## Overview

Reviewing every change with an independent reviewer is either too expensive to keep doing or, once it gets skipped under pressure, too thin where it matters. This skill spends the expensive review only where a hidden defect is costly, and replaces it everywhere else with **cheaper checks that run every time**.

The tier of each task is decided in the plan (`planning-and-task-breakdown`, with the assignment rules in its `references/review-tiers.md`) and approved by the user with the plan. **This skill is how a tier is carried out.**

## When to Use

- A task is implemented and its gates are green — time to review it at its tier
- You are unsure whether a change needs an independent reviewer
- Mid-build, a task turned out to touch more than the plan expected (raise the tier)
- Tests pass but you suspect they could not fail for the property they claim

**When NOT to use:** documentation-only work with no behavior. Run the project's doc checks and move on.

## The Tiers at a Glance

| Tier | Trigger (readable from the diff) | What happens | Independent reviewer? |
|---|---|---|---|
| **2** | **2a** writes/deletes data across ownership boundaries, transactions, locking · **2b** auth, permissions, ownership, route guards, tokens/sessions, access or billing gates | Everything in Tier 1 plus an independent reviewer that tries to *break* the change | **Yes** — the only tier |
| **1** | New branching logic that isn't 2a/2b: read endpoints, pure functions, normalizers, new behavior-locking tests, UI changes (including shared components and stores) | Gates, invariant tests, hand mutation (≤ 20 mutants), self-read with the checklist, live smoke run | No |
| **0** | Docs and text, translation keys, one- or two-line fixes with plain correctness, mechanical changes, soft config | Gates, read your own diff, smoke run if there is a UI or endpoint | No |

The tier comes from **the kind of defect the change can cause, not the size of the diff.** A one-line change to a permission check is Tier 2; a 300-line README rewrite is Tier 0.

## Carrying Out Each Tier

### Tier 0

1. Run the project's gates (types, lint, tests, the fast checks from `02-constraints.md`).
2. Read your own diff top to bottom.
3. If there is a UI or endpoint: a live smoke run with the console captured (see `test-scenario`'s browser notes for the capture pattern).
4. Report one line: `Tier 0 — <reason>`. Do not load the review skills.

### Tier 1

Everything in Tier 0, plus:

1. **Invariant tests for the defect class involved**, written once and kept in the suite (see below). They are not run by an agent each slice; they run in the suite forever.
2. **Hand mutation, at most 20 mutants** (see below). Add supplementary mutants for any logic you changed after the first live run.
3. **A deliberate second read of the diff** against the eight-class checklist below, using `code-review-and-quality` lightly — read by you, with **no reviewer agent and no review command**.
4. **A live smoke run with the console captured**, whenever there is UI or an endpoint.

Changes that land in Tier 1 with an **extra obligation**:

| Change | Extra obligation |
|---|---|
| Run lifecycle, streaming, result-saving paths | Invariant test on states (nothing stuck in "queued/running" without a gate) + smoke run with the console captured |
| Migrations, schema, seeders, production config | Rehearse on a throwaway database + a schema-parity test. A seeder that touches user-owned data is Tier 2a |
| Global store selectors, or effects that write a store | Test that the selector is stable (two calls, same reference) + smoke run with the console captured |
| Public contracts (response envelope, error codes, DTOs) | Contract-parity test (types ↔ documented contract) + a row-by-row table for any data policy |

### Tier 2

Everything in Tier 1, plus an independent review (below), using `doubt-driven-development`, `code-review-and-quality`, and `security-and-hardening` (always, because the trigger is data ownership or access). Add `performance-optimization` if the bar in `02-constraints.md` has a performance budget.

## The Eight-Class Defect Checklist

Read at every tier before you report. Each class is a way that green gates have hidden a real defect.

1. **Fakes without real semantics.** A mock/fake repository that doesn't actually filter by owner, mode, or status. → Use a fake with the real query semantics.
2. **Unstable selectors.** A store selector that builds a new object or array on every call (in reactive UI stores this causes endless re-renders). → Return a stable reference.
3. **A guard that mirrors another gate without a parity test.** → Add a test that calls the real gate over every row.
4. **Front-end fixtures or catalogs that differ from the API** (stage codes, options, required fields). → Derive or diff them from the source of truth.
5. **Ownership lookups not keyed by every scoping column** (user **and** mode/status/project). → Key by all of them.
6. **Un-gated "live"/"queued" status; subscriptions or polling never cleaned up.** → Gate the status; clean up on unmount/abort.
7. **Tests that copy the code's behavior** — assertions that follow the implementation rather than the contract. → Assert the contract.
8. **Memory or cache shared across accounts or projects** (local storage, global stores not scoped per user/project). → Scope every key.

## Invariant Tests (written once, kept forever)

Pick the ones that match the defect class; each should be able to fail for exactly the property it names.

- **Guard ↔ gate parity.** The guard and the real gate agree on *every* row of the shared table or catalog and on every scenario: only the required columns present, all fields present, and each required column removed one at a time. The test **calls the real gate**, it doesn't re-implement it.
- **No user content leaves the building.** Anything the user typed or uploaded must not appear in queries or payloads to third parties. Assert on the **arguments actually sent**.
- **Fake repositories with real semantics** (class 1).
- **Stable selectors** (class 2): two calls with the same state return the same reference.

## Hand Mutation

A test that cannot fail proves nothing. Mutation asks the question directly: *if I break this line, does a test notice?*

1. **Write the mutants as data, not as edits.** A JSON file with a list of `{id, file, from, to, tests}` — each mutant replaces exactly one occurrence of `from` with `to`. Target the new logic: flip comparisons, drop a filter, swap an owner id, remove a guard, return early.
2. **Run them in a sandbox copy of the project**, never in your working tree (mutating the working tree collides with other work and strands a broken file if the process dies).
3. **Run the runner** shipped in this skill's `scripts/` folder. Resolve the path from wherever the skill is installed (for example `.claude/skills/tiered-review/scripts/mutation-runner.js`):

   ```bash
   node <skill-dir>/scripts/mutation-runner.js mutants.json --cwd <sandbox-dir>
   ```

   ```json
   {
     "command": "npx vitest run {tests}",
     "mutants": [
       { "id": "owner-filter", "file": "src/orders/repo.js",
         "from": "where: { id, userId }", "to": "where: { id }",
         "tests": ["test/orders.test.js"] }
     ]
   }
   ```

   `command` is any test command; `{tests}` is replaced by the mutant's test files. The runner needs Node 18+, whatever language the project uses.
4. **Read the result honestly:**
   - **Killed** — a test failed for the right reason. Good.
   - **Survived** — the tests still pass. A test is missing or cannot fail. Fix the *test*, then re-run; don't delete the mutant.
   - **Invalid** — `from` was not found or not unique. The mutation wasn't applied; fix the mutant (a silently unapplied mutation looks like a survivor or a kill).
   - **Error** — the suite failed to load (syntax error, missing module). That is **not** a kill; make the mutant well-formed. Mutants that introduce a made-up identifier only break loading.
5. **Limits:** ≤ 20 mutants at Tier 1, ≤ 40 per cycle at Tier 2 (`--max`). A bigger slice means split the slice, not raise the limit.

The runner refuses to start if the unmutated suite is red, restores every file after each mutant (and verifies it is byte-identical), and heals from a journal if the process was hard-killed mid-mutation.

## The Tier 2 Independent Review

Run it from the main session (a reviewer must never spawn another reviewer).

1. **Extract the artifact and the contract** — the diff or function, and what it must satisfy. **Do not pass your conclusions or your reasoning** (see `doubt-driven-development`, Step 2–3).
2. **Write 3–6 concerns from the trigger class** into the prompt, e.g. "cross-project ownership on create and delete", "a client-supplied id that is trusted", "a transaction that can leave half-written state".
3. **Use the adversarial prompt** from `doubt-driven-development` verbatim.
4. **Tell the reviewer to MUTATE, not only read.** This is the highest-impact instruction. Reviews that only read have passed tests that could not fail for the property claimed. The reviewer copies the code into a sandbox, writes a mutants file (not one edit-and-test per tool call — that is where the cost explodes), and runs the runner.
5. **Give the reviewer a sandbox, not the working tree.** Copy source plus manifest/config/test config and any files the tests read; link the dependency directory (symlink or junction) instead of copying it; **never copy `.env` or secrets**; one sandbox per reviewer. Use the language's copy API rather than a shell command for paths with spaces.
6. **Bound each cycle:** ≤ 40 tool calls, ≤ 40 mutants, ≤ 20 minutes, **at most 2 cycles**. If it doesn't fit, the slice is too big — split it.
7. **Offer a cross-model second opinion** through the question tool every cycle (see `doubt-driven-development`). Skipping is a valid answer; not asking is not.
8. **Reconcile every finding:** fix it, or record it as debt that needs a design decision. Don't silently redesign when the fix crosses an ask-first boundary from the spec.
9. **Mutation-check your own guardrail claims** ("this guard blocks X") before handing off, not only other people's.
10. If the reviewer is cut off by a rate limit, continue the *same* reviewer rather than starting over — its transcript is intact.

## Changing a Tier

- **Raise automatically** when (i) the Tier 1 checks (invariant tests, smoke run, mutation) uncover a 2a/2b-class defect, or (ii) while building you find the task touches a 2a/2b trigger the plan didn't expect. Raise it and tell the user.
- **Lower only with the user's explicit permission**, recorded in the plan. "We're in a hurry" and "it's a small diff" are not reasons.
- **The user may ask for an independent reviewer on any task at any time.** That is their choice about their risk, not a downgrade; don't keep offering it.

## Reporting

One compact line per task, in the reply and in `STATUS.md`:

```
Task 4 — Tier 1 (new read endpoint). Gates green. Invariant: no-user-content-in-query added.
Mutation: 14 mutants, 14 killed (2 added after smoke). Smoke: console clean.
```

```
Task 7 — Tier 2b (changes who can read a project). Gates green. Reviewer cycle 1: 2 findings
(1 fixed, 1 recorded as debt D-3). Mutation by reviewer: 31 mutants, 29 killed, 2 survivors → tests added, re-run 31/31.
```

If a serious defect slips through a Tier 0–1 task, report it with its defect class and propose a new invariant test or a new trigger. Never quietly lower the standard, and never quietly raise reviewer usage.

## Honest Limits

Replacing reviewer agents at Tier 0–1 with invariant tests, mutation, and smoke runs trades cost for risk. The author of a change is blind to the author's own defects, and without a second pair of eyes some can slip through. Say so when proposing tiers, and **measure what your own reviewers actually found and what they cost** before relying on cost figures from anywhere else, including this document.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "All my tests pass, so it's reviewed" | Passing says nothing about tests that can't fail. Mutation is the check. |
| "Small diff, Tier 0" | Tier is by defect class. One line in a permission check is Tier 2. |
| "A reviewer agent for everything is safest" | It is also the thing that gets skipped when it's slow. Spend it where a defect is expensive. |
| "I'll lower the tier, we're in a hurry" | Only the user can. Record their permission. |
| "The mutant survived, so I'll drop it" | A survivor is a missing or toothless test. Fix the test. |
| "I'll mutate in the working tree, it's quicker" | It collides with other work and strands a broken file if interrupted. Use a sandbox copy. |
| "The reviewer read the code and found nothing" | Reads have approved tests that couldn't fail. Tell it to mutate. |

## Red Flags

- A task with no tier, or a tier justified by diff size
- An independent reviewer used on a Tier 0–1 task, or none on a Tier 2 task
- A tier lowered without the user's recorded permission
- Mutation run in the working tree; mutants applied one edit per tool call
- A survivor "explained away" instead of closed with a test
- An `error` result counted as a kill
- A reviewer told your conclusion instead of the artifact and contract
- Cost or token figures quoted from another project as if they were yours
- Reviewer cycles beyond 2, or bounds raised instead of the slice split

## Verification

- [ ] Every finished task has a one-line report stating its tier and the checks run
- [ ] Tier 1: invariant tests for the defect class exist in the suite; ≤ 20 mutants, no survivors left open; smoke run done where there is UI/endpoint
- [ ] Tier 2: an independent reviewer ran (≤ 2 cycles) with a sandbox and the instruction to mutate; every finding is fixed or recorded; the cross-model offer was made
- [ ] The eight-class checklist was read before each report
- [ ] Any tier change is logged in the plan; lowering has the user's permission recorded
- [ ] No mutation touched the working tree; the sandbox held no secrets
