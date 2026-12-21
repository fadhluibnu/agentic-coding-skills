---
name: planning-and-task-breakdown
description: Breaks an approved spec into small, ordered, verifiable tasks with acceptance criteria, dependency order, checkpoints, and a review tier per task, traced back to the spec's success criteria and the live test scenario. Use when you have a spec and quality bar and need an implementable plan, when a task feels too large or vague to start, when scope must be communicated to a human, or when work could be parallelized across sessions or agents.
---

# Planning and Task Breakdown

## Overview

Decompose work into small, verifiable tasks with explicit acceptance criteria. Good task breakdown is the difference between an agent that completes work reliably and one that produces a tangled mess. Every task should be small enough to implement, test, and verify in one focused session.

This is stage 6 — the last stage of the `define-and-plan` chain. By now the intent, spec (with S-numbered criteria), quality bar, and—on the `with-scenario` track—the live test scenario exist; **the plan is where all of them become tasks.** Planning earlier than this means rewriting it.

## When to Use

- You have a spec and need to break it into implementable units
- A task feels too large or vague to start
- Work needs to be parallelized across agents or sessions
- You need to communicate scope to a human
- The implementation order isn't obvious

**When NOT to use:** single-file changes with obvious scope, or when the spec already contains well-defined tasks.

## Inputs and Output

**Read first:** `STATUS.md`, then `00-idea-refine.md`, `01-spec.md` (and module specs), `02-constraints.md`, and—only when `STATUS.md` shows `Track: with-scenario`—`03-test-scenario.md` in the initiative folder (see `define-and-plan`). If you are planning outside the chain, use the same folder rules so there is one place to look.

**Output:** `04-plan.md` in the initiative folder, holding the plan and the task list together.

- **External tracker:** if the project's agent rules or the user designate an issue tracker (GitHub Issues, Jira, Linear, …), create one tracker item per task instead of a checklist, mapping the task fields below onto the tracker's fields. Note it at the top of `04-plan.md` ("Tasks tracked in Linear project FOO") and keep the Task List section as an ordered index of item ids or links.
- **Never overwrite an incomplete plan.** Before writing, check whether `04-plan.md` (or an old `tasks/plan.md` / `tasks/todo.md`) exists with unchecked tasks:
  - Replanning the **same** work → update it in place, and move the superseded version to a "History" appendix at the bottom of the same file.
  - **Different** work → stop and ask. The unchecked tasks may be mid-build in another session. Never delete, overwrite, or rename another plan's files yourself.

## The Planning Process

### Step 1: Operate read-only

Before writing the plan, read — don't build:

- The approved stage files, and the relevant codebase sections
- Existing patterns and conventions
- Dependencies between components; risks and unknowns

**Do NOT write code, install dependencies, or change the project during planning.** The output is `04-plan.md`, not an implementation. If your agent has a plan mode, use it.

### Step 2: Identify the dependency graph

Map what depends on what:

```
Database schema
    │
    ├── API models/types
    │       │
    │       ├── API endpoints
    │       │       │
    │       │       └── Frontend API client
    │       │               │
    │       │               └── UI components
    │       │
    │       └── Validation logic
    │
    └── Seed data / migrations
```

Implementation follows the graph bottom-up: foundations first.

### Step 3: Slice vertically

Instead of all the database, then all the API, then all the UI — build one complete path at a time.

**Bad (horizontal):**
```
Task 1: Build entire database schema
Task 2: Build all API endpoints
Task 3: Build all UI components
Task 4: Connect everything
```

**Good (vertical):**
```
Task 1: User can create an account (schema + API + UI for registration)
Task 2: User can log in (auth schema + API + UI for login)
Task 3: User can create a task (task schema + API + UI for creation)
Task 4: User can view the task list (query + API + UI for the list)
```

Each vertical slice delivers working, testable functionality.

### Step 4: Pull in what the earlier stages require

A plan that only covers the spec is missing tasks. Add them explicitly:

- **From `02-constraints.md`:** installing each chosen tool, wiring the fast/task/full check scripts, the pointer line in the project's agent rules, and any floor-guard setup. These are changes to the project — they were deliberately held back until now.
- **From `03-test-scenario.md` (`with-scenario` track):** a final task, **"Run the live scenario, record results, fix findings, re-run"**, and a cleanup task for the test data.
- **When `Track: without-scenario`:** instead of a live scenario task, add a final task, **"Run full verification gates from `02-constraints.md` and confirm S1…Sn traceability"**.
- **From the spec's Boundaries:** any "Ask first" action (new dependency, schema change, CI change) becomes a task flagged **Needs approval**, so it is not discovered mid-build.

### Step 5: Write tasks

Each task, whether in the markdown list or as a tracker item:

```markdown
## Task [N]: [Short descriptive title]

**Description:** One paragraph on what this accomplishes.

**Satisfies:** S2, S3  (spec success criteria; scenario steps 4–6 on `with-scenario`, or verifying test/gate on `without-scenario`)

**Acceptance criteria:**
- [ ] [Specific, testable condition]
- [ ] [Specific, testable condition]

**Verification:**
- [ ] Tests pass: [the repository's focused-test command]
- [ ] Build succeeds: [the repository's build command]
- [ ] Manual check: [what to verify]

**Dependencies:** [Task numbers, or "None"]

**Files likely touched:**
- `src/path/to/file.ts`
- `tests/path/to/test.ts`

**Estimated scope:** [XS | S | M — see sizing]

**Review tier:** [0 | 1 | 2] — [reason] — [trigger visible in the diff]

**Needs approval:** [none | the ask-first action]
```

Every spec criterion S1…Sn must be cited by at least one task, and every task must cite at least one criterion (or be an explicit enabling task such as installing a check tool).

### Step 6: Assign a review tier to every task

How much independent review a change gets depends on **the kind of defect it can cause, not the size of the diff.** Assign a tier per task using [references/review-tiers.md](references/review-tiers.md), and write the reason and the trigger — something readable from the diff, not a feeling.

- The `tiered-review` skill carries each tier out during the build.
- The tier is **approved by the user together with the plan.**
- During the build it may only be **raised**. **Lowering it requires the user's explicit permission, recorded in the plan.** "I want it faster" is not a reason.
- The user may ask for an independent reviewer on any task at any time; that is their call, not a downgrade of the standard.

### Step 7: Order and checkpoint

Arrange tasks so that:

1. Dependencies are satisfied (foundation first)
2. Each task leaves the system in a working state
3. A verification checkpoint follows every 2–3 tasks
4. High-risk tasks come early (fail fast)

```markdown
## Checkpoint: After Tasks 1-3
- [ ] All tests pass
- [ ] Application builds without errors
- [ ] Core user flow works end-to-end
- [ ] Review with the user before proceeding
```

## Task Sizing Guidelines

| Size | Files | Scope | Example |
|------|-------|-------|---------|
| **XS** | 1 | Single function or config change | Add a validation rule |
| **S** | 1-2 | One component or endpoint | Add a new API endpoint |
| **M** | 3-5 | One feature slice | User registration flow |
| **L** | 5-8 | Multi-component feature | Search with filtering and pagination |
| **XL** | 8+ | **Too large — break it down further** | — |

If a task is L or larger, break it down. An agent performs best on S and M tasks.

**Break a task down further when:**
- It would take more than one focused session (roughly 2+ hours of agent work)
- You can't state the acceptance criteria in three bullets or fewer
- It touches two or more independent subsystems (e.g. auth and billing)
- You find yourself writing "and" in the title

## Plan Document Template

```markdown
# Implementation Plan: [Feature/Project Name]

Initiative: <slug> · Track: <with-scenario | without-scenario> · Spec: 01-spec.md · Bar: 02-constraints.md · Scenario: <03-test-scenario.md | n/a (without-scenario track)>

## Overview
[One paragraph]

## Architecture Decisions
- [Decision and rationale]

## Task List

### Phase 1: Foundation
- [ ] Task 1: ... — tier 1
- [ ] Task 2: ... — tier 0

### Checkpoint: Foundation
- [ ] Tests pass, builds clean

### Phase 2: Core Features
- [ ] Task 3: ... — tier 2 (writes user-owned data)

### Checkpoint: Core Features
- [ ] End-to-end flow works

### Phase 3: Verify & Polish
<!-- with-scenario track -->
- [ ] Task N: Run the live scenario, record results, fix, re-run — tier 1
- [ ] Task N+1: Clean up test data
<!-- without-scenario track (use instead of Tasks N and N+1 above) -->
- [ ] Task N: Run full verification gates from 02-constraints.md and confirm S1…Sn traceability — tier 0

### Checkpoint: Complete
- [ ] All S-criteria met, scenario results recorded (or full gates verified on `without-scenario`)
- [ ] Ready for review

## Traceability

<!-- Use "Scenario steps" on with-scenario, or "Verification / gate" on without-scenario -->
| Criterion | Tasks | Scenario steps / Verification gate |
|---|---|---|
| S1 | 1, 3 | 1–4 (or `npm test` — `auth.spec.ts`) |

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| [Risk] | [High/Med/Low] | [Strategy] |

## Open Questions
- [Question needing human input]

## History
[Superseded versions of this plan, newest first — only when replanning the same work]
```

## Parallelization

When several agents or sessions are available:

- **Safe in parallel:** independent feature slices, tests for already-built features, documentation
- **Must be sequential:** database migrations, shared-state changes, dependency chains
- **Needs coordination:** features sharing an API contract — define the contract first, then parallelize

## Approval and Handoff

Present the plan as a summary (phases, task count, tiers, the riskiest tasks, anything needing approval) and ask for an explicit yes through the question tool. On yes:

1. Set stage 6 to `approved` in `STATUS.md`, with `Next step: Ready to build — Task 1`.
2. Close with the continuation prompt from `define-and-plan`.
3. **Do not start implementing in the same reply** unless the user says to. Approving a plan is a gate, not a trigger.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "I'll figure it out as I go" | That's how you get a tangled mess and rework. Ten minutes of planning saves hours. |
| "The tasks are obvious" | Write them down anyway. Explicit tasks surface hidden dependencies and forgotten edge cases. |
| "Planning is overhead" | Planning is the task. Implementation without a plan is just typing. |
| "I can hold it all in my head" | Context windows are finite. Written plans survive session boundaries and compaction. |
| "The old plan is stale, I'll replace it" | Unchecked tasks may be mid-build in another session. Overwriting destroys state that exists nowhere else. Stop and ask. |
| "Tiers are paperwork, I'll review everything the same" | Uniform review is either too expensive to keep doing or too thin where it matters. Tier by defect class. |
| "The scenario and the checks can be planned later" | Then they get skipped under deadline. They are tasks now. |

## Red Flags

- Implementation starting without a written, approved task list
- Overwriting a plan that still has unchecked tasks for different work, without asking
- Tasks without acceptance criteria, or without a verification step
- A spec criterion no task cites, or tasks citing no criterion
- No task for the live scenario run (on `with-scenario`) or full verification gates (on `without-scenario`), or for installing the checks chosen in stage 4
- A task with no review tier, or a tier justified by "it's a small diff"
- A tier lowered mid-build without the user's recorded permission
- All tasks XL-sized; no checkpoints; dependency order ignored
- Ask-first actions (dependencies, schema, CI) hidden inside tasks instead of flagged
- Tasks scattered across both a markdown list and a tracker
- Code or dependency changes made during planning

## Verification

- [ ] `04-plan.md` exists in the initiative folder (or the tracker is named at its top)
- [ ] Every task has acceptance criteria and a verification step
- [ ] Every task cites the S-criteria it satisfies; every S-criterion is cited
- [ ] Tasks from stage 4 (tool installs, check scripts, pointer line) and final verification (stage 5 scenario run and cleanup on `with-scenario`, or full verification gates from `02-constraints.md` on `without-scenario`) are present
- [ ] Every task has a review tier with a reason and a trigger from the diff
- [ ] Ask-first actions are flagged as needing approval
- [ ] Dependencies are identified and the order is correct
- [ ] No task touches more than ~5 files
- [ ] Checkpoints exist between phases
- [ ] No pre-existing incomplete plan was overwritten without the user's explicit confirmation
- [ ] The user explicitly approved the plan and `STATUS.md` shows stage 6 approved
- [ ] The reply ended with a continuation prompt, and nothing was built yet
