---
name: spec-driven-development
description: Writes a structured, numbered-criteria specification before any code exists, with a scope check that splits bundled requirements into a capability map of modules. Use when starting a new project, feature, or significant change and no specification exists yet, when drafting a PRD or requirements document with objectives and scope, when requirements are unclear or only exist as a vague idea, or when one request spans several independently testable capabilities.
---

# Spec-Driven Development

## Overview

Write a structured specification before writing any code. The spec is the shared source of truth between you and the human — it defines what is being built, why, and how everyone will know it is done. Code without a spec is guessing.

This is stage 3 of the `define-and-plan` chain. It owns **Specify** (and the scope check before it). Planning and task breakdown deliberately come *later*, after the quality bar and (on the `with-scenario` track) the live test scenario exist — see "Handoff".

## When to Use

- Starting a new project or feature
- Requirements are ambiguous or incomplete
- The change touches multiple files or modules
- You are about to make an architectural decision
- The work would take more than ~30 minutes

**When NOT to use:** single-line fixes, typo corrections, or changes whose requirements are unambiguous and self-contained.

## Where the Output Goes

- **Inside the `define-and-plan` chain:** `01-spec.md` in the initiative folder. If Phase 0 produced a capability map, `01-spec.md` holds the map and an index, and each module gets `01-spec-<module-id>.md` beside it.
- **Standalone:** `SPEC.md` at the repo root, unless the project says otherwise.
- **If the project already uses an external spec system** (OpenSpec or similar), keep that system's artifact format and storage instead of creating a duplicate. This skill owns the clarification, content, and approval gates; the external tool owns how the approved spec is stored.

## The Gated Workflow

Do not advance until the current gate is passed by an explicit user yes.

```
SCOPE CHECK ──→ SPECIFY ──→ (handoff) CONSTRAINTS ──→ [TEST SCENARIO] ──→ PLAN ──→ BUILD
      │            │
      ▼            ▼
    Human        Human
    reviews      reviews
```

### Phase 0: Scope Check

Most requests describe one capability. If this one does, skip straight to Specify — Phase 0 exists for the exception.

**Detect.** Decompose before specifying when one request bundles several independently testable capabilities:

- It names distinct capabilities with their own consumers or data (identity, billing, notifications, reporting)
- Acceptance criteria cluster into groups that could ship and be verified separately
- One capability could be cut or replaced without rewriting the others' requirements

**Propose a capability map before any spec is written** — small and reviewable, a module table plus a build order:

```markdown
# Capability Map: [Initiative Name]

| Module id | Responsibility | Depends on |
|---|---|---|
| identity | Accounts, sessions, SSO | — |
| billing | Plans, invoices, payments | identity |
| notifications | Email and webhook fan-out | identity |
| reporting | Usage dashboards | billing, notifications |

Build order: identity → billing, notifications → reporting
```

- **Stable module ids.** Kebab-case, chosen once, never renamed mid-initiative. Specs, plans, and tasks select work by id.
- **One direction of dependency, no cycles.** If two modules each need the other, they are one module.
- **Interfaces live at the boundary.** The map records that `billing` depends on `identity`; the contract between them belongs in the provider module's spec.

**The map is gated like every phase.** Ask the user to approve module boundaries, dependency direction, and build order *before* any module spec is written. Reviewing ten lines is cheap; getting the map wrong is not. Then run Specify for each module in dependency order, and save the approved map at the top of `01-spec.md`.

### Phase 1: Specify

Start from the confirmed intent and the chosen direction (the earlier stages' files), not from a blank page. Ask the human clarifying questions through the question tool until requirements are concrete — one at a time, best guess first, in their language.

**Surface assumptions immediately**, before writing any spec content:

```
ASSUMPTIONS I'M MAKING:
1. This is a web application (not native mobile)
2. Authentication uses session-based cookies (not JWT)
3. The database is PostgreSQL (based on the existing schema)
4. We're targeting modern browsers only
→ Correct me now or I'll proceed with these.
```

Don't silently fill in ambiguous requirements. The spec exists to surface misunderstandings before code does — and assumptions are the most dangerous kind.

**Write the spec covering six core areas:**

1. **Objective** — what are we building and why? Who is the user? What does success look like?
2. **Commands** — full executable commands with flags, not just tool names.
   ```
   Build: npm run build
   Test:  npm test -- --coverage
   Lint:  npm run lint --fix
   Dev:   npm run dev
   ```
3. **Project Structure** — where source lives, where tests go, where docs belong.
4. **Code Style** — one real snippet beats three paragraphs. Include naming conventions and an example of good output.
5. **Testing Strategy** — framework, locations, coverage expectations, which test levels for which concerns.
6. **Boundaries** — a three-tier system:
   - **Always:** run tests before commits, follow naming conventions, validate inputs
   - **Ask first:** schema changes, adding dependencies, changing CI config
   - **Never:** commit secrets, edit vendor directories, remove failing tests without approval

Read the repo for 2–4 first (commands, structure, style, test setup); don't ask the user for what `package.json` and the tree already say.

**Spec template:**

```markdown
# Spec: [Project/Feature Name]

## Objective
[What we're building and why. Who it's for.]

## Success Criteria
S1. [Specific, testable condition]
S2. [Specific, testable condition]
...

## Tech Stack
[Framework, language, key dependencies with versions]

## Commands
[Build, test, lint, dev — full commands]

## Project Structure
[Directory layout with descriptions]

## Code Style
[Example snippet + key conventions]

## Testing Strategy
[Framework, test locations, coverage requirements, test levels]

## Boundaries
- Always: [...]
- Ask first: [...]
- Never: [...]

## Out of Scope
[What this deliberately does not do — carry over the Not-Doing list]

## Open Questions
[Anything unresolved. Mark each: blocks approval / does not block]
```

**Number every success criterion (S1, S2, …).** Later stages trace to these ids: the test scenario (on the `with-scenario` track) or verification gates prove them, and every task in the plan cites the ones it satisfies. A criterion that cannot be checked yes/no is not finished.

**Reframe vague instructions as success criteria:**

```
REQUIREMENT: "Make the dashboard faster"

REFRAMED:
S1. Dashboard LCP < 2.5s on a 4G connection
S2. Initial data load completes in < 500ms
S3. No layout shift during load (CLS < 0.1)
→ Are these the right targets?
```

This lets you loop and problem-solve toward a clear goal instead of guessing what "faster" means.

**Gate:** summarize the spec, list the open questions that block approval, and ask for an explicit yes. Blocking questions must be answered first.

## Handoff

Specify ends at an approved spec. In this chain, three things come next, in order:

1. `constraint-driven-development` — the quality bar and its numbers
2. `test-scenario` — *(on the `with-scenario` track)* the live scenario that will prove S1…Sn
3. `planning-and-task-breakdown` — components, order, risks, and tasks

The plan comes last on purpose: tasks must already include the checks and the live test. If the user wants to jump to a plan from here, point out what the skipped stages would have added, then follow their call and record it in `STATUS.md`.

## Keeping the Spec Alive

The spec is a living document:

- **Update when decisions change** — if the data model must change, update the spec first, then implement.
- **Update when scope changes** — features added or cut show up here, and downstream stage files get marked `needs re-check`.
- **Commit the spec** — it belongs in version control beside the code.
- **Reference the spec in PRs** — link the section and the S-ids each change implements.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "This is simple, I don't need a spec" | Simple work needs short specs, not none. A two-line spec with numbered criteria is fine. |
| "I'll write the spec after I code it" | That is documentation, not specification. The value is forcing clarity before code. |
| "The spec will slow us down" | Fifteen minutes of spec prevents hours of rework. |
| "Requirements will change anyway" | That is why it is a living document. An outdated spec still beats none. |
| "The user knows what they want" | Even clear requests carry implicit assumptions. The spec makes them visible. |
| "It's one big feature; splitting it is overhead" | If criteria cluster into independently testable groups, a monolithic spec forces every task to reason over the whole contract. A ten-line map is the cheap alternative. |
| "I'll decompose during planning" | Planning slices tasks within a spec. By then the oversized artifact exists. Decide module boundaries before the spec is written. |
| "I'll plan right after the spec, constraints and tests can come later" | Tasks written before the quality bar and the live test lack the checks and have to be rewritten. |

## Red Flags

- Code or implementation planning started without a written, approved spec
- Success criteria that are adjectives ("fast", "intuitive") instead of checkable conditions, or that carry no S-id
- "Should I just start building?" asked before "done" is defined
- Features implemented that appear in no spec or task
- Architectural decisions made without being written down
- One spec whose requirements span several independently testable capabilities
- Module boundaries decided implicitly during implementation because no map was approved
- Assumptions filled in silently instead of listed for correction
- Open questions that block approval left unanswered at the gate

## Verification

- [ ] The spec covers all six core areas plus Out of Scope
- [ ] Every success criterion is numbered, specific, and checkable yes/no
- [ ] Boundaries (Always / Ask first / Never) are defined
- [ ] Assumptions were listed and corrected by the user
- [ ] No open question that blocks approval remains
- [ ] The user explicitly approved the spec
- [ ] It is saved to a file in the repository (or the external spec tool)
- [ ] If the request bundled several capabilities, a capability map was approved before any module spec, and every module spec traces to a module id in it
- [ ] `STATUS.md` shows this stage approved, with decisions logged
