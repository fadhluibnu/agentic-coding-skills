# Agentic Coding Skills

**Define and plan before you build. Verify before you call it done.** A field-tested workflow for AI coding agents, packaged as installable skills: interview → refine → spec → quality bar → live test scenario → task plan → build in thin slices → review by risk → prove it live — with one saved file per stage, so the work survives the end of a session.

🇮🇩 [Baca dalam Bahasa Indonesia](README.id.md)

```bash
npx skills add fadhluibnu/agentic-coding-skills
```

> **Status: v0.1 — Define & Planning and Build & Verify** (23 skills). Release & ship skills are planned (see [Roadmap](#roadmap)).
> Builds on [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT) — see [what's different](#whats-different-from-agent-skills).

## Why

Most failed AI-assisted work fails before the first line of code. The agent builds a confident answer to a question nobody asked, or the plan lived only in a chat that got compacted away.

This pack fixes that with three ideas:

1. **A fixed order.** Intent → ideas → spec → quality bar → live test → plan. Each stage assumes the one before it, and none can be silently skipped or merged.
2. **One file per stage.** Every stage writes a named file into your repo, and a `STATUS.md` tracks which stages are approved. Nothing important lives only in the conversation.
3. **Resumable by design.** A new session reads `STATUS.md`, sees what is settled, and picks up at the next step. Every stage ends with a copy-paste prompt for the next session.

It works with agents that read the `SKILL.md` format. Questions to you go through your agent's structured question tool when it has one (for example `AskUserQuestion` in Claude Code), and fall back to plain one-at-a-time questions when it doesn't.

## Install

**Any agent — one command** (uses the open [`skills` CLI](https://github.com/vercel-labs/skills)):

```bash
npx skills add fadhluibnu/agentic-coding-skills                          # all skills
npx skills add fadhluibnu/agentic-coding-skills --list                   # browse first
npx skills add fadhluibnu/agentic-coding-skills --skill define-and-plan  # just one
```

Each skill is self-contained, so installing a single one still brings its own reference files. Tested with Claude Code; other agents that support the `SKILL.md` format use the same files.

**Claude Code plugin:**

```
/plugin marketplace add fadhluibnu/agentic-coding-skills
/plugin install agentic-coding-skills@agentic-coding-skills
```

**Manual:** clone this repo and copy the folders under `skills/` into your agent's skills directory (for Claude Code: `.claude/skills/` in a project, or `~/.claude/skills/` for all projects).

## Quick start

In your project, tell your agent:

> Use the **define-and-plan** skill. I want to build *&lt;what you want&gt;*.

The agent agrees a short name and track (`with-scenario` or `without-scenario`) for the work (the *initiative*), then walks the stages below, asks you to approve each one, and saves what you agreed. To skip the live scenario upfront — for a pure refactor, internal library/CLI, or work with no live environment — say so directly:

> Use the **define-and-plan** skill (without test-scenario). I want to build *&lt;what you want&gt;*.

You can stop at any point and resume later: *"Continue the initiative `<name>`."*

Once the plan is approved, tell it to build: *"Use the **build-and-verify** skill."* (See [Build & Verify](#build--verify).)

### The six stages

Two tracks are supported and recorded in `STATUS.md`: **`with-scenario`** (all 6 stages) and **`without-scenario`** (omits stage 5; `04-plan.md` keeps its filename).

| # | Skill | Saves | You approve |
|---|---|---|---|
| 1 | [`interview-me`](skills/interview-me/SKILL.md) | confirmed intent | what you actually want, in your own words |
| 2 | [`idea-refine`](skills/idea-refine/SKILL.md) | `00-idea-refine.md` | the direction, MVP scope, and what you are **not** doing |
| 3 | [`spec-driven-development`](skills/spec-driven-development/SKILL.md) | `01-spec.md` | the spec, with numbered success criteria S1…Sn |
| 4 | [`constraint-driven-development`](skills/constraint-driven-development/SKILL.md) | `02-constraints.md` | the quality bar: numbers, reasons, checking commands |
| 5 | [`test-scenario`](skills/test-scenario/SKILL.md) *(`with-scenario` only)* | `03-test-scenario.md` | the live scenario that will prove S1…Sn |
| 6 | [`planning-and-task-breakdown`](skills/planning-and-task-breakdown/SKILL.md) | `04-plan.md` | the task list, with a review tier per task |

The conductor, [`define-and-plan`](skills/define-and-plan/SKILL.md), runs them in order and owns `STATUS.md`.

### What lands in your repo

```
docs/initiatives/<initiative>/
├── STATUS.md             progress, decisions (append-only), open questions, next step
├── 00-idea-refine.md     confirmed intent + chosen direction
├── 01-spec.md            objective, S1…Sn, commands, boundaries
├── 02-constraints.md     the quality bar, each number with its reason and command
├── 03-test-scenario.md   steps, expected results, variants, results (with-scenario track only)
└── 04-plan.md            tasks, checkpoints, traceability to S1…Sn
```

Prefer a different folder? Add a line such as `Initiative artifacts: design/` to your `AGENTS.md` or `CLAUDE.md`. The skills also reuse what your project already has — an existing definition of done, a spec system, an issue tracker — instead of creating a competing copy.

## Build & Verify

[`build-and-verify`](skills/build-and-verify/SKILL.md) takes the approved `04-plan.md` and works through it **one task at a time**: build in thin test-first slices, run the quality gates, review at the task's tier, tick it off, and stop at each checkpoint for your go. It loads skills **by the kind of work in front of it**, not all at once, and records progress in a *Build progress* section of the same `STATUS.md`. At the end—on the `with-scenario` track—it runs the live scenario from stage 5, writes the results, fixes what failed, and runs the same scenario again as proof; on the `without-scenario` track, it runs the full verification gates from `02-constraints.md` and confirms `S1…Sn` traceability.

| Skill | Used for |
|---|---|
| [`build-and-verify`](skills/build-and-verify/SKILL.md) | the conductor: task loop, which skill when, progress, finish |
| [`tiered-review`](skills/tiered-review/SKILL.md) | carrying out the three review tiers; a hand-mutation runner |
| [`incremental-implementation`](skills/incremental-implementation/SKILL.md) · [`test-driven-development`](skills/test-driven-development/SKILL.md) | every task that writes code |
| [`context-engineering`](skills/context-engineering/SKILL.md) · [`source-driven-development`](skills/source-driven-development/SKILL.md) | getting the right context and facts into the session |
| [`api-and-interface-design`](skills/api-and-interface-design/SKILL.md) · [`frontend-ui-engineering`](skills/frontend-ui-engineering/SKILL.md) | designing contracts; building UI |
| [`debugging-and-error-recovery`](skills/debugging-and-error-recovery/SKILL.md) | only when something is actually broken |
| [`code-review-and-quality`](skills/code-review-and-quality/SKILL.md) · [`doubt-driven-development`](skills/doubt-driven-development/SKILL.md) | reviewing; the independent reviewer at Tier 2 |
| [`code-simplification`](skills/code-simplification/SKILL.md) · [`security-and-hardening`](skills/security-and-hardening/SKILL.md) · [`performance-optimization`](skills/performance-optimization/SKILL.md) | when their trigger applies |

### Frontend Variant (No API Testing)

For frontend developers who want the same workflow tailored to UI engineering without touching the original conductors, two dedicated skills are included:

- **[`frontend-define-and-plan`](skills/frontend-define-and-plan/SKILL.md)** — optimizes Define & Planning for UI flows, client state, accessibility, and typed frontend API contracts. Reads API contracts **strictly from Postman Collection `.json` or Markdown `.md` docs**, and never calls or probes APIs manually (supports both `with-scenario` and `without-scenario` tracks).
- **[`frontend-build-and-verify`](skills/frontend-build-and-verify/SKILL.md)** — builds UI slices one task at a time from the approved plan and Postman `.json`/`.md` docs, mocking all API boundaries and enforcing **strictly zero API testing**.

It records three setup parameters in `STATUS.md`: **`Type`** (`feature` or `refactor`), **`Integration`** (`mock-only` for UI slicing first with local mock data behind a clean data-layer abstraction, or `api-integrated` for full wiring from `.json`/`.md` docs — or existing codebase contracts on unchanged refactors — with **zero leftover mock data** or hardcoded potentially-dynamic data in production code), and **`Track`** (`with-scenario` or `without-scenario`). Any parameter omitted from your prompt is asked one at a time through your AI agent's structured question tool (falling back to plain-text questions if none exists).

> Use the **`frontend-define-and-plan`** skill (`feature`, `api-integrated`). API docs are in `docs/api.postman_collection.json`. I want to build *&lt;what you want&gt;*.
> Use the **`frontend-define-and-plan`** skill (`feature`, `mock-only` — UI slicing with mock data first). I want to build *&lt;what you want&gt;*.
> Use the **`frontend-define-and-plan`** skill (`refactor`, `without-scenario`). I want to refactor *&lt;component or module&gt;*.

### Three review tiers

Review depth follows **the kind of defect a change can cause, not the size of the diff**, and is written per task in the plan:

- **Tier 2** — the change writes or deletes data across ownership boundaries, or decides access or billing. An **independent reviewer** tries to *break* it in a sandbox copy.
- **Tier 1** — new logic that isn't Tier 2. No reviewer agent: gates, invariant tests kept in the suite, up to 20 hand-written mutants, a self-read against an eight-class defect checklist, and a live smoke run.
- **Tier 0** — docs, text, one-line fixes, mechanical changes. Gates and a read of your own diff.

The bundled [`mutation-runner.js`](skills/tiered-review/scripts/mutation-runner.js) runs a list of mutants you write as JSON against your test command, refuses to start on a red baseline, restores every file byte-for-byte (even after a hard kill), and tells a real kill from a suite that merely failed to load. It needs Node 18+, whatever language your project uses.

## What's different from agent-skills

The upstream skills are an excellent base. Of the twelve upstream skills in Build & Verify, four are unchanged, six differ by only a handful of lines (paths and pointers), and two are genuinely adapted (`doubt-driven-development`, `code-review-and-quality`). [NOTICE.md](NOTICE.md) has the exact numbers. The adaptations that matter are listed below.

- **A conductor and persistent progress.** `define-and-plan`, `STATUS.md`, an append-only decision log, a resume protocol, and a continuation prompt after every stage. *(new)*
- **Interview through the question tool, one question per call, best guess first.** In your language, in plain words.
- **A live test-scenario stage.** Written before the code, from the spec's criteria, with mandatory reload, interrupt, and error variants; run live at the end and fixed until it passes. *(new)*
- **Spec first, plan last.** Numbered success criteria that later stages trace to; the plan comes after the quality bar and the scenario, so tasks already include the checks and the live run.
- **Decide, don't touch.** The constraints stage records the bar but installs nothing; installs become plan tasks you approve. It also never creates a second "definition of done" beside one you already have.
- **A review tier on every task.** Independent review is reserved for changes that write user data or decide access/billing; everything else relies on cheaper, repeatable checks. Tiers are approved with the plan and can only be lowered with your say-so. *(new)*
- **Independent review only where it pays.** `doubt-driven-development` runs at Tier 2 only, and its reviewer is told to *mutate* the code, not just read it. *(adapted)*
- **Load skills by moment.** The build conductor names which skill to load for which kind of work, so a task doesn't start with twelve skills' worth of context. *(new)*
- **A bar that can't be quietly lowered.** Gates come from the constraints stage; the build conductor treats new suppressions, skipped tests, and edited thresholds as a stop-and-ask.
- **Time pressure never silently removes a stage.** A deadline shortens each stage; dropping one is your decision, on the record.

Full provenance, skill by skill: [NOTICE.md](NOTICE.md).

## Roadmap

- **Release & ship** — pre-launch checks, staged rollout, and rollback; the upstream skills for git workflow, CI/CD, documentation, and launch are not included yet because they need the same adaptation work

Not promised to the day. v0.1 covers the whole path from an idea to a verified build; releasing is deliberately left to you.

## Contributing

See [AGENTS.md](AGENTS.md) for the skill format and the hard rules (self-contained skills, no project-specific content). Run `npm run validate` before opening a pull request.

## License

MIT — see [LICENSE](LICENSE). Built on [agent-skills](https://github.com/addyosmani/agent-skills) by Addy Osmani (MIT); see [NOTICE.md](NOTICE.md).
