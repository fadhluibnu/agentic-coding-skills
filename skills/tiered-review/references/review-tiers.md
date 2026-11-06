# Review Tiers

How much independent review a change gets should follow **the kind of defect it can cause**, not the size of its diff. A one-line change to a permission check is riskier than a 300-line change to a README. Three tiers keep the expensive kind of review — an independent reviewer with a fresh context — for the places where a hidden defect is costly, and replace it elsewhere with cheaper checks that run every time.

The tier is written **per task in the plan**, with a reason and a trigger that can be read from the diff. The user approves the tiers together with the plan. This file defines the tiers and how they are assigned; the `tiered-review` skill carries them out during the build, and keeps an identical copy of this file.

## Tier 2 — independent reviewer

Use a separate, fresh-context reviewer (an agent that sees only the artifact and the contract, not your reasoning) when the task touches **either**:

- **2a — Writes or deletes data across ownership boundaries.** Create / update / delete / upsert on data owned by users, projects, or tenants; transactions; locking; anything where a wrong filter touches someone else's rows.
- **2b — Decides access or billing.** Authentication, permissions, ownership checks, route guards, tokens and sessions, entitlement or payment gates that *decide* access or what gets billed. (Reading an entitlement only to render a label is tier 1.)

For tier 2, the reviewer should try to **break** the change, not only read it: copy it to a sandbox, weaken a line, run the tests, and report whether the tests notice. Reads alone have missed tests that could not fail for the property they claimed. Work in a sandbox copy, never the working tree.

Bound the effort: a fixed number of tool calls and mutations per cycle, and at most two cycles. If the slice is too big to review within that, split the slice — don't raise the bound.

## Tier 1 — no independent agent

New branching logic that is not 2a or 2b: a new read endpoint, a pure function or normalizer, new tests that lock behavior, UI changes (including shared components and stores).

Obligations, all cheap and repeatable:

- The project's gates pass (types, lint, tests, the checks from `02-constraints.md`)
- **Invariant tests written once and kept in the suite**, for the defect class involved (for example: a guard and the gate it mirrors agree on every row of the shared table; no user-entered content reaches a third-party query; a fake repository behaves like the real one; a store selector returns a stable reference)
- A few hand-written mutations of the new logic to confirm the tests can fail
- A live smoke run with the console captured, when there is UI or an endpoint

The following also land here, each with an extra obligation:

| Change | Extra obligation |
|---|---|
| Run lifecycle, streaming, or result-saving paths | Invariant test on states (nothing stuck "queued" without a gate) and a live smoke run with the console captured |
| Migrations, schema, seeders, production configuration | A rehearsal on a throwaway database and a schema-parity test. A seeder that touches user-owned data is tier 2a |
| Global store selectors or effects that write a store | Test that the selector is stable (two calls, same reference) and a live smoke run |
| Public contracts (response envelope, error codes, DTOs) | A contract-parity test (types ↔ documented contract) and a row-by-row table for any data policy |

## Tier 0 — gates only

Documentation and text, translation or catalog keys, a one- or two-line fix whose correctness is plain, mechanical changes (renames, formatting, file moves), soft configuration.

Obligations: the project's gates pass; read your own diff; if there is a UI or endpoint, a live smoke run with the console captured. One line in the report: "Tier 0 — reason".

## Rules for assigning and changing tiers

1. **Assign by defect class, not diff size.** The trigger must be visible in the diff.
2. **Only raise during the build.** If a task turns out to touch tier-2 territory that was not expected, raise it and tell the user.
3. **Lowering needs the user's explicit permission,** recorded in the plan. "We're in a hurry" and "it's small" are not reasons.
4. **Automatic rise:** if the tier-1 checks (invariant tests, smoke run, mutations) uncover a 2a/2b-class defect — ownership, access, billing, data deletion — the task moves up to tier 2.
5. **The user may ask for an independent reviewer on any task at any time.** That is their decision about their risk, not a downgrade of the standard; don't keep offering it.
6. If a serious defect slips through a tier 0–1 task, report it with its defect class and propose a new invariant test or a new trigger. Never quietly lower the standard, and never quietly raise reviewer usage.

## Honest limits

Replacing reviewer agents at tiers 0–1 with invariant tests, mutations, and smoke runs trades cost for risk. The code's author is blind to the author's own defects, and without a second pair of eyes some defects can slip through. State that trade-off to the user when proposing tiers, and measure what the reviewer actually found before relying on cost numbers from anywhere else.
