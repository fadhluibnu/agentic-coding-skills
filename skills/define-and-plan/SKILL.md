---
name: define-and-plan
description: Runs the Define & Planning phase as one ordered, resumable workflow — interview, idea refinement, spec, constraints, optional live test scenario, task plan — supporting both with-scenario and without-scenario tracks with one saved file per stage and a STATUS.md that survives session boundaries. Use when starting any non-trivial feature, project, or change before writing code, when resuming a half-finished initiative in a new session, or when the user asks to plan something properly or to continue where the last session stopped.
---

# Define and Plan

## Overview

Most failed AI-assisted work fails before the first line of code: the agent built a confident answer to a question nobody asked, or the plan lived only in a chat that was compacted away. This skill fixes both by running the Define & Planning phase in **a fixed stage order, each producing one saved file, with progress tracked in a `STATUS.md` that any later session can pick up cold.**

It supports two tracks: **`with-scenario`** (6 stages, default for user-facing, API, or end-to-end behavior) and **`without-scenario`** (5 stages, omitting stage 5 for pure refactors, libraries/CLIs, or work without a live environment).

It also supports an optional **`Codemap`** setting: **`with-codemap`** (uses the `show-my-code` skill to load or build `.show-my-code/` overview and per-module maps before specifying, and refreshes affected module maps after build) or **`without-codemap`** (skips visual codemaps entirely).

It is a conductor. It does not replace the stage skills; it says which one runs when, where its output goes, what "approved" means, and how to resume.

## When to Use

- A feature, project, or change that would take more than ~30 minutes, touches several files, or has requirements that aren't fully written down
- The user says "let's plan this properly", "before we build…", "I want to think this through first"
- A session starts and an unfinished initiative exists (a `STATUS.md` with stages not yet approved)
- The user asks to continue a previous session's work

**When NOT to use:**

- Single-line fixes, renames, typo corrections, formatting, file moves
- Pure questions ("how does X work?") and explanations
- The user has explicitly skipped planning for a specific task — record the skip in `STATUS.md` if an initiative exists, then proceed
- Non-interactive contexts (CI, scheduled runs, autonomous loops): the interview stages need a live user. Flag the missing decisions as blockers instead of guessing

## The Chain

Run in this order. Do not reorder, merge, or skip stages on your own.

| # | Stage skill | Produces | Gate (explicit user approval of…) |
|---|---|---|---|
| 1 | `interview-me` | Confirmed intent (first section of `00-idea-refine.md`) | the restated intent |
| 2 | `idea-refine` | `00-idea-refine.md` | the chosen direction, MVP scope, and Not-Doing list |
| 3 | `spec-driven-development` | `01-spec.md` | the spec, with numbered success criteria S1…Sn |
| 4 | `constraint-driven-development` | `02-constraints.md` | the quality bar: numbers, reasons, checking commands |
| 5 | `test-scenario` *(with-scenario track only)* | `03-test-scenario.md` | the live scenario that will prove S1…Sn |
| 6 | `planning-and-task-breakdown` | `04-plan.md` | the task list, with a review tier per task |

Why this order: intent before ideas, ideas before spec, the quality bar before the plan (so tasks include the checks), and—on the `with-scenario` track—the live test before the plan (so tasks include making it pass). A plan written earlier than that has to be rewritten.

### Two Tracks

- **`with-scenario`** (stages 1 → 2 → 3 → 4 → 5 → 6): creates `03-test-scenario.md` and runs it live at the end of `build-and-verify`. Default for UI flows, API integrations, or any user-visible end-to-end behavior.
- **`without-scenario`** (stages 1 → 2 → 3 → 4 → 6): omits stage 5 (`03-test-scenario.md` is not created); stage 6 still writes `04-plan.md` so filenames stay fixed across initiatives. In `STATUS.md`, stage 5 is marked `not applicable (without-scenario track)`. Suitable for pure refactors, internal libraries/CLIs, or projects with no live test environment.
- **Choosing the track:** If the user specifies it in their prompt (for example, "use `define-and-plan` without `test-scenario`"), record `Track: without-scenario` in `STATUS.md` immediately without asking again. Otherwise, ask once through the question tool (at initiative setup alongside the slug, or right after stage 4 `02-constraints.md` if unclear earlier), placing the best fit first as `(Recommended)`.
- **Switching tracks mid-initiative:** Requires explicit user approval; append a row to `Decisions`, update `Track:` in `STATUS.md`, and mark `04-plan.md` as `needs re-check` if already written.

### Codemap Option (`with-codemap` vs `without-codemap`)

- **`with-codemap`:** runs at two points during planning (both strictly read-only on application code) and **always maps per module** whenever an initiative touches 2+ modules:
  1. **AS-IS context (before drafting `01-spec.md`):** check `.show-my-code/codemap.json` (Level 1 overview), `.show-my-code/modules/INDEX.md`, and **each affected module's** `.show-my-code/modules/<module-slug>/codemap.json`. Read existing maps as architectural context; if missing or stale on an existing codebase, offer/run the `show-my-code` skill **one module at a time** (Single Module Mode, `--no-video`, or Batch Mode for 5+ modules; never merge multiple modules into one codemap).
  2. **TO-BE Blueprint (at the end of Stage 3, before `01-spec.md` approval):** run the `show-my-code` skill in **Planned Blueprint Mode** (`--no-video`), keeping planned blueprints separate from AS-IS maps:
     - **Single-module initiative:** write to `.show-my-code/plans/<initiative>/`.
     - **Multi-module initiative (2+ modules):** **create one dedicated TO-BE blueprint per affected module** at `.show-my-code/plans/<initiative>/<module-slug>/` — **never** combine multiple modules into one `codemap.json`. Each per-module blueprint carries its own internal nodes (max 12), `nodes[].apis` (from static API docs when applicable), `nodes[].functions` (`name`, `file`, `params`, `returns`, `logic`, `calls`, plus `participants` & `sequence` with `branch` and `why`/`input`/`output` data traces). Optionally, `.show-my-code/plans/<initiative>/` may hold only a thin cross-module overview (1 node per module) when cross-module flows need visualizing, while every module's internal detail lives in its own `<module-slug>/` folder.
     - Record the affected module slugs in `STATUS.md` (`Modules: <slug1>, <slug2>, ...`) and point the user to `<repo>/.show-my-code/dashboard.html` to inspect every planned module map in one place before approving `01-spec.md`.
  - If `show-my-code` setup (Playwright/Chromium) is not installed yet, ask before running setup or continue without blocking planning.
- **`without-codemap`:** do not read, create, or invoke `show-my-code` during planning or build.
- **Choosing `Codemap`:** If the user specifies it in their prompt (e.g., `with-codemap` or `without-codemap`), record it directly in `STATUS.md` without asking again. Otherwise, ask once at initiative setup via the structured question tool (putting `with-codemap` first as `(Recommended)` for existing or multi-module repos, and `without-codemap` for tiny/greenfield changes).
- **Switching `Codemap` mid-initiative:** Requires explicit user approval; append a row to `Decisions` and update `Codemap:` in `STATUS.md`.

## Where Files Live

Resolve the initiative folder in this order and use the first that applies:

1. A line in the project's agent rules (`AGENTS.md`, `CLAUDE.md`, or similar) such as `Initiative artifacts: <path>`
2. A documented project convention for design docs (`docs/design/`, `rfcs/`, …) — use it, with the same file names inside a per-initiative subfolder
3. Default: `docs/initiatives/<initiative>/`

Rules:

- **`<initiative>` is a kebab-case slug chosen once with the user and never renamed.** Every file, note, and continuation prompt uses it.
- **File names are fixed:** `STATUS.md`, `00-idea-refine.md`, `01-spec.md`, `02-constraints.md`, `03-test-scenario.md` (`with-scenario` track only), `04-plan.md` (always `04-plan.md` on both tracks). A multi-module spec adds `01-spec-<module-id>.md` beside `01-spec.md`, which keeps the capability map and index.
- **Respect the project's own rules about files.** If the repo forbids new top-level folders, has a docs linter, or already owns one of these artifacts, follow it and say so in `STATUS.md`.
- **Never create a competing source of truth.** Before writing, check whether the project already has an owner for each kind of thing — a definition of done, a `CONSTRAINTS.md`, a spec system such as OpenSpec, an issue tracker. Reuse it and link to it from the stage file instead of duplicating it.

## STATUS.md — Progress That Survives the Session

Create it at the start of the first stage and update it **before ending every reply that finished or changed a stage**.

```markdown
# Initiative: <name>

Slug: <initiative> · Track: <with-scenario | without-scenario> · Codemap: <with-codemap | without-codemap> · Modules: <module-slug(s) or single> · Started: <date> · Last updated: <date>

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
| 2026-01-12 | Web only, no native app | Users are on desktop; halves scope | 1 |

## Open questions
- <question> — blocks stage <n> / does not block

## Next step
<one sentence: what the next session should do first>
```

Rules:

- **`approved` only after an explicit yes** from the user. "Sounds good", silence, and "whatever you think" are not approval — see `interview-me` for how to handle them.
- **Decisions are appended, never edited.** If a decision changes, add a new row that supersedes the old one and say which.
- **Changing an earlier stage re-opens later ones.** Update the earlier file, log the decision, and mark every downstream stage file whose content depends on it `needs re-check`.
- **A skipped stage needs the user's say-so** and a reason in the status cell.

## Starting or Resuming

1. **Look for existing initiatives** — `STATUS.md` files under the initiative folder.
   - One unfinished initiative that matches the user's ask → resume it.
   - Several unfinished → ask which one (list them by name and next step).
   - None → start a new one: agree on the slug, track, and codemap option (using the user's explicit choices directly if stated in their prompt), create the folder and `STATUS.md`, begin stage 1.
2. **Read `STATUS.md` first**, then only the stage files you need (the latest approved one and the one in progress). Do not re-read everything, and do not re-derive facts that an approved file already states. When exploring large repos, follow the Token-Saver Tool Routing rules in the `context-engineering` skill if optional tools (`agy-fast`, `context-mode`, `rtk`) are available.
3. **Do not relitigate recorded decisions.** If the user's new message contradicts one, point at the Decisions row and ask whether it has changed.
4. **Say where you are** in one line before working: "Resuming `<initiative>`: stages 1–3 approved, stage 4 in progress."

## Running a Stage

For each stage, in order:

1. Load the stage skill and follow it.
2. Write the stage file. Draft first, in the file, so the work survives a dropped session.
3. Present a **summary** of the file to the user, not the whole document, and ask for approval through the question tool.
4. On an explicit yes: set `approved` and the date in `STATUS.md`, log any decisions, set `Next step`.
5. Close the reply with the continuation prompt (below), then move to the next stage only if the user is still in the same session and wants to continue.

A stage is not finished until its file is saved **and** `STATUS.md` is updated.

## Asking Questions

Every question to the user during this phase goes through your agent's structured question tool (Claude Code: `AskUserQuestion`). If there is none, ask in plain text, one question at a time.

- **One question per call** in the interview stages. The user reacts to a single guess far better than to a batch.
- **Your best guess is the first option and is labelled `(Recommended)`.** Offer 2–4 options; the tool adds a free-text "Other" by itself.
- **Use the user's language** — the language they wrote in, not the language of this skill — and plain words. If a technical term is unavoidable, explain it in half a sentence.
- **Never ask what you can read.** Look in the repo, the docs, and earlier stage files first.
- Open-ended questions that have no sensible options ("what happened last time?") go in plain chat.

## Time Pressure and Scope

A deadline, "make it quick", or "30 minutes" does **not** authorize merging or dropping stages. Shorter is fine; fewer stages is a decision for the user. If the time limit makes the chain look too heavy, ask once: keep all six stages with minimal content (a stage file can be ten lines), or skip a named stage on the record. Never silently compress six files into one.

## When the User Brings Their Own Test Cases

Written cases such as "1. create a workspace, 2. fill the form, 3. press next…" are raw material for stage 5. Keep the user's steps and wording, add expected results and the invisible checks (network, console, data), then run them live at the end of the build and fix what breaks. Do not replace them with cases you invented.

## The Continuation Prompt

Sessions end and context gets compacted. After **every stage** and when the plan is approved, finish the reply with a copy-paste block the user can open a new session with. Use a fenced block tagged `text`, not `bash` — it is a prompt, not a shell command.

````text
Continue the initiative "<initiative>" (Track: <with-scenario | without-scenario>, Codemap: <with-codemap | without-codemap>).
Read first: <initiative folder>/STATUS.md, then <latest stage file>.
Done: <what was just approved, one line>.
Next: <stage number and name>, using the `<stage-skill>` skill.
Rules: the decisions in STATUS.md are settled — do not reopen them. Investigate the repo
before proposing anything, and ask me through the question tool, one question at a time.
````

Keep it to what a cold session needs: where to read, what is settled, what comes next.

## If Your Agent Has Persistent Memory

Store **one pointer**, not a copy: the initiative slug, where its `STATUS.md` lives, and its one-line state. The files in the repo stay the single source of truth; a memory that duplicates them goes stale and then lies.

## After the Plan Is Approved

The phase ends when `04-plan.md` is approved. Set every active stage to `approved` (on the `without-scenario` track, stage 5 stays `not applicable (without-scenario track)`), write `Ready to build` under Next step, and give the continuation prompt. Do not start implementing in the same reply unless the user says to — approval of a plan is not a request to execute it.

When the user says to build, continue with the `build-and-verify` skill. It reads this same `STATUS.md`, adds a Build progress section to it, and works through `04-plan.md` task by task.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The user is in a hurry, I'll fold it all into one document" | Speed changes how much goes in each file, not how many files there are. Ask before cutting; a ten-line stage file is fast. |
| "The ask is clear, skip the interview" | Run the hypothesis-and-confidence check from `interview-me`. If you can't predict the user's next three answers, it isn't clear. |
| "I'll update STATUS.md at the end" | Sessions die mid-stage. A stale STATUS.md is worse than none because the next session trusts it. |
| "Previous stages are probably still right, I'll skip re-checking" | When an earlier decision changes, mark the downstream files `needs re-check`; silent drift is how plans stop matching specs. |
| "I'll put the files somewhere convenient" | Fixed names and one folder are what let a cold session find everything. Follow the resolution order. |
| "Approving the plan means I should start building" | Approval is a gate, not a trigger. Wait for the user's go. |

## Red Flags

- Code written, or the repo modified, before the plan was approved (installing tools included — record them as plan tasks instead)
- Two stages collapsed into one file, or a stage file that exists with no `STATUS.md` entry
- `approved` set on a "sounds good" or on silence
- A new `CONSTRAINTS.md`, definition of done, or tracker created next to one the project already has
- Questions asked as a numbered list in chat while a question tool was available
- The continuation prompt missing at the end of a stage, or tagged `bash`
- A resumed session that re-derives facts instead of reading the approved files
- On `with-codemap` with 2+ modules: collapsing multiple modules into a single combined `codemap.json` instead of generating one blueprint per module under `.show-my-code/plans/<initiative>/<module-slug>/`

## Verification

- [ ] The initiative has a slug, a folder, and a `STATUS.md` created at the start
- [ ] Stage files use the fixed names and sit in the resolved folder
- [ ] Every approved stage has an explicit yes from the user and a date in `STATUS.md` (and stage 5 is `not applicable (without-scenario track)` when `Track: without-scenario` is recorded)
- [ ] `Codemap:` (`with-codemap` or `without-codemap`) and `Modules:` are recorded in `STATUS.md`; when `with-codemap`, AS-IS maps were checked per module before stage 3 and TO-BE blueprint(s) were generated at `.show-my-code/plans/<initiative>/` (single module) or **one per module** at `.show-my-code/plans/<initiative>/<module-slug>/` (2+ modules, linked from `.show-my-code/dashboard.html`) for user visual verification at stage 3 (or setup-missing fallback recorded)
- [ ] Decisions are appended, with reasons; superseded ones are marked, not deleted
- [ ] The project's existing documents and trackers were checked and reused, not duplicated
- [ ] Every user-facing question used the question tool (or plain text one-at-a-time when none exists), in the user's language
- [ ] The reply that ended each stage closed with a `text` continuation prompt
- [ ] Nothing in the project outside the initiative folder was changed during the phase
