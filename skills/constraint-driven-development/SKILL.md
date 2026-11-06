---
name: constraint-driven-development
description: Establishes a project's quality bar as a written contract with numbers, reasons, and checking commands, and stops agents quietly lowering it. Interviews the user on which dimensions matter, supplies sane default thresholds when they have no number in mind, and watches the diff for a weakened bar — new suppressions, skipped or deleted tests, stripped assertions, unimplemented stubs, thresholds edited down. Use when no quality bar is written down, when the user says "set up constraints" or "define our standards", when coverage, performance, accessibility or security thresholds need choosing, or when an agent keeps silencing checks or skipping tests to reach green.
---

# Constraint-Driven Development

## Overview

Other skills describe what good looks like — five review axes, a test cycle, a threat list. All of that is prose an agent reads and may or may not follow, and none of it survives the end of the session.

This skill produces something different: a written record of **this project's** bar, with numbers, that outlives the conversation and can be checked mechanically.

The reason matters. When you wrote the code yourself, reading it told you whether it was any good. An agent writes more in an afternoon than anyone reads that week, so the judgement moves out of your head and into checks that run around the loop. Those checks need to exist, need numbers you actually chose, and need to fire close enough to the work that the agent fixes its own output.

Specs say what to build. Tests prove it works. Constraints define what "good enough to ship" means — *before* anyone argues about it in a pull request.

This is stage 4 of the `define-and-plan` chain. **In this phase you decide and record; you do not modify the project.** Installing tools and wiring hooks become tasks in the plan.

## When to Use

- Starting a project or significant feature and no quality bar is written down
- The user asks to "set up constraints", "add quality gates", "define our standards", or "stop the agent shipping junk"
- An agent is producing volume nobody reads line by line
- CI has checks but nobody can say which block a merge and which are decoration
- Coverage, performance, or accessibility numbers get argued per-PR instead of decided once
- You're about to run an autonomous loop and the only thing between it and main is a test suite the agent also wrote

**When NOT to use:**

- The project already has a written bar and the user isn't changing it — read it and follow it
- One-off scripts, spikes, throwaway prototypes
- The user wants a code review right now, or a CI pipeline built — those are different jobs
- Code with a two-week expected lifetime — the floor below is still worth it, the rest isn't

**Non-interactive contexts** (CI, scheduled runs, autonomous loops): don't run the interview. Apply the Floor below, note that you did, and flag the rest for a human.

## Where the Output Goes

Two places, with different jobs:

1. **`02-constraints.md`** in the initiative folder (inside the `define-and-plan` chain) — always written. It holds this initiative's numbers, each with its **reason** and the **command that checks it**, plus a link to the project-wide bar.
2. **The project-wide bar** — one file that outlives any initiative.
   - If the project has **no** written bar → create `CONSTRAINTS.md` at the repo root (template below).
   - If the project **already has** an owner of "done" — a definition-of-done document, a `CONSTRAINTS.md`, a CI policy file, a docs linter that enforces one — **do not create a competing file.** Keep the initiative's numbers in `02-constraints.md`, and propose promoting them into the existing owner as an *ask-first* item in the stage summary. The user decides.

Two sources of truth for "done" is how bars quietly diverge.

## The Process

### Step 1: Detect before you ask

Never ask what you can read. Before the first question, gather:

| What | Where to look |
|------|---------------|
| Language and stack | `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml` |
| Test runner | dev dependencies, `test` script, existing test files |
| Existing linters | `eslint.config.*`, `biome.json`, `.ruff.toml` |
| Coverage today | `coverage/` output, or run the suite once |
| CI | `.github/workflows/`, `.gitlab-ci.yml` |
| Agent harness and rules | `.claude/`, `.codex/`, `AGENTS.md`, `CLAUDE.md` |
| An existing bar | definition-of-done docs, `CONSTRAINTS.md`, contributing guides |

Report what you found in two or three lines, then ask only what is left.

### Step 2: At most four questions, each with a default

Use the structured question tool (Claude Code: `AskUserQuestion`), one question per call, best guess first and labelled `(Recommended)`, in the user's language and plain words. Every question has a default, so "I don't know" is a complete answer that still yields a working config.

```
Q1: Beyond the floor, which of these do you want enforced?
    (a) Test coverage on new code   (b) Security scanning   (c) Performance budgets
    (d) Accessibility               (e) Architecture boundaries
GUESS/DEFAULT: (a) and (b) — you have a test runner and you handle user input.
Say what each pick costs: (c) and (d) need a running URL, (e) needs a rules file written.
```

```
Q2: When a check fails mid-task, should the agent be blocked or just warned?
GUESS/DEFAULT: Block on the floor, warn on everything else for the first two weeks.
```

```
Q3: Do you have target numbers in mind, or should I measure where you are today and hold that line?
GUESS/DEFAULT: Measure and hold (see Ratchets). Most teams have no number, and an invented one gets ignored.
```

```
Q4: What's the slowest check you'll tolerate before the agent hands work back?
GUESS/DEFAULT: About 90 seconds at task end, unlimited in CI.
```

**If the project already has a floor or a written bar, ask only two:** which extra checks, and which thresholds. Stop at four regardless — a twelve-question intake produces a config nobody understands.

### Step 3: Write it down

`02-constraints.md` always; the project-wide file per "Where the Output Goes". The project-wide template:

```markdown
# Constraints

Last reviewed: <date> by <owner>

## Floor (always enforced, no setup required)

- No new suppression comments: `@ts-ignore`, `eslint-disable`, `# noqa`, `# type: ignore`
- No unimplemented stubs: `throw new Error("Not implemented")`, empty `catch {}`
- No skipped or deleted tests without a reason in the commit message
- No secrets in source
- This file does not get weakened to make a change pass

## Enforced with numbers

| Dimension | Rule | Why this number | Checked by | Runs at |
|-----------|------|-----------------|-----------|---------|
| Types | Zero type errors | Free to hold | `tsc --noEmit` | every edit |
| Lint | Zero errors from our config | Free to hold | `biome check` | every edit |
| Secrets | None in source | A leak is irreversible | `gitleaks detect --redact` | every edit |
| Coverage | Changed lines ≥ 80% | Forces a test, allows a config line | `vitest run --coverage` + git diff | task end, CI |
| Security: code | No high findings | Below high is mostly noise | `semgrep scan --config p/default` | CI |
| Security: deps | Nothing at high or above | Same | `osv-scanner scan source -r .` | CI |
| Accessibility | Zero critical or serious | Moderate/minor are debatable | `axe $PREVIEW_URL --tags wcag2a,wcag2aa,wcag21aa` | preview deploy |
| Performance | LCP ≤ 2500ms, CLS ≤ 0.1 | Core Web Vitals "good" | `lighthouse $PREVIEW_URL --output=json` | preview deploy |

Every row names the command that produces the verdict. A dimension with a
number and no command is an aspiration, not a constraint.

## Measured, not yet enforced

| Metric | Today | Direction |
|--------|-------|-----------|
| Project coverage | 62.4% | must not fall |
| Bundle size (main) | 184 kB | must not grow |

## Exceptions

| ID | Rule | Path | Reason | Owner | Expires |
|----|------|------|--------|-------|---------|
| W1 | `no-explicit-any` | `src/legacy/**` | Rewrite tracked in ENG-441 | @owner | <date + 90 days> |
```

The pointer line (`Read CONSTRAINTS.md before writing code. Do not weaken it to make a change pass.` in `AGENTS.md` / `CLAUDE.md`) is a **plan task**, not something to edit now.

### Step 4: Choose the tool for each dimension

Picking a dimension means picking a mechanism. Don't leave the user with a number and no way to check it, and don't invent a checker when a de facto one exists — these are listed because their rule formats and thresholds are what the ecosystem targets, so the team's existing config keeps working.

| Dimension | Tool | Install | Run | Gate on |
|-----------|------|---------|-----|---------|
| Types (TS) | tsc | already there | `tsc --noEmit` | any error |
| Types (Python) | mypy | `pip install mypy` | `mypy .` | any error |
| Lint | your existing config | already there | `eslint .` / `biome check` / `ruff check` | any error |
| Coverage (JS) | your test runner | already there | `vitest run --coverage` (or `jest --coverage`) | coverage of changed lines |
| Coverage (Python) | pytest-cov | `pip install pytest-cov` | `pytest --cov --cov-report=lcov` | same |
| Security: code | Semgrep | `pipx install semgrep` | `semgrep scan --config p/default --config p/owasp-top-ten` | any high finding |
| Security: secrets | gitleaks | `brew install gitleaks` | `gitleaks detect --redact --no-banner` | any finding |
| Security: dependencies | osv-scanner | `brew install osv-scanner` | `osv-scanner scan source -r .` | high or above |
| Performance: page | Lighthouse | `npm i -D lighthouse` | `lighthouse $URL --output=json --quiet` | LCP, CLS, score |
| Performance: bundle | size-limit | `npm i -D size-limit` | `size-limit --json` | per-entry byte budget |
| Accessibility | axe-core | `npm i -D @axe-core/cli` | `axe $URL --tags wcag2a,wcag2aa,wcag21aa` | zero critical or serious |
| Architecture | dependency-cruiser | `npm i -D dependency-cruiser` | `depcruise --validate src` | any violation |
| Assertion quality | Stryker | `npm i -D @stryker-mutator/core` | `stryker run --mutate <changed files>` | mutation score |

**Here, only record the choice and the install command.** Adding a dependency is an ask-first action and this phase doesn't modify the project: each install becomes a task in the plan, unless the user asks to install now.

Five things bite if skipped:

1. **`--redact` on gitleaks is not optional.** Without it the matched secret lands in the agent's transcript. Report the rule and location, never the value.
2. **Lighthouse and axe need a URL.** They only work against a running app. If the project has none — a CLI, a library — say so and drop the dimension rather than invent a check that can't run.
3. **Scope the expensive ones to the diff.** Mutation testing on the whole repo takes hours and gets turned off; on the changed files, under a minute. Same for Semgrep, which takes a path list.
4. **Coverage needs no second test run.** Read the lcov the suite already writes and intersect it with `git diff`.
5. **Semgrep's registry rules are free to run; check the licence before redistributing them.** `opengrep` is a drop-in fork with the same rule format.

Record the same commands as scripts so they run without an agent:

```json
{
  "scripts": {
    "check:fast": "tsc --noEmit && eslint . && gitleaks detect --redact --no-banner",
    "check:task": "npm run check:fast && vitest run --coverage",
    "check:full": "npm run check:task && semgrep scan --config p/default && osv-scanner scan source -r ."
  }
}
```

`check:fast` runs after an edit, `check:task` when the agent thinks it's done, `check:full` in CI. The constraints file is canonical (it carries the reason beside each command); the scripts mirror it. If they drift, the file wins.

### Step 5: Wire it to the lifecycle

The biggest mistake is running everything everywhere. A check that stalls the agent gets switched off, and a gate people switched off is worse than none, because the bar still looks like it exists.

| Moment | What runs | Budget |
|--------|-----------|--------|
| Each edit | Types, lint, secrets, the floor | under 5s, changed files only |
| Task end | Related tests, coverage on changed lines | under 90s |
| Review | Everything, plus the guards in Step 6 | minutes |
| Ship / CI | Direction checks, no regressions | CI |

1. **Scope to the diff.** Coverage of changed lines is a number the agent can move; project coverage is one it inherited.
2. **Cost decides placement.** Anything over a few seconds leaves the edit loop.

### Step 6: Guard the bar itself

If the agent writes the code and the checks, do the checks prove anything? Half right, and worth engineering around.

Agents don't craft clever loopholes. They hit a red check and take the cheapest road to green. Watch for these five moves in the diff:

1. **The threshold moved.** A budget lowered, a severity dropped, a check removed from the fast stage. Compare the constraints file against its state at the branch point.
2. **A test got easier.** `.skip` added, a test file deleted, assertions pulled out of tests that stayed.
3. **A checker got silenced.** New `@ts-ignore` or `eslint-disable`. Four deserve special attention because they switch off a check you rely on: `istanbul ignore` drops code from coverage instead of testing it, `Stryker disable` hides a surviving mutant, `nosemgrep` and `gitleaks:allow` do it for security findings.
4. **Work is unfinished.** A stub that throws, an empty `catch` turning failure into silence, a `TODO` where the implementation should be.
5. **An exception appeared.** A new row in the Exceptions table nobody discussed.

None of this needs tooling beyond `git diff`. **Tightening the bar should be silent; loosening it should be loud.**

The floor has no de facto tool of its own, so an agent asked to enforce it tends to hand-roll a checker, and two agents write two different ones. A reference implementation of the five checks ships with this skill: [references/floor-guard.md](references/floor-guard.md) (diff-scoped, exit `0`/`1`/`2`, patterns adaptable per ecosystem). Adapt that rather than reinventing it.

**Not all checks are equally circular.** Rank them by one question: *can the agent make this pass by writing code that doesn't work?*

- **External** — axe-core encodes WCAG, `osv-scanner` reads a vulnerability database, Lighthouse measures a real browser. The agent can't argue with these.
- **Project** — your lint rules, your layer boundaries. A human owns the file.
- **Suite** — your own tests. The most useful, and the only genuinely circular one.

A bar made entirely of the third kind is worth less than one with an outside opinion in it. Check that at least one external constraint is present.

### Step 7: Ratchets, when you don't have a number

Set 80% coverage on a codebase at 62% and you get a red build forever, then a team that learns to ignore red builds.

The alternative asks for no decision: record where you are, then refuse to get worse. Put it in "Measured, not yet enforced" with today's number and a direction. Every check compares against the recorded value, not an aspiration. When a number improves, update it; when it drops, that's the finding.

Models are rewarded for passing tests, which can be evaluated in seconds. Architectural rot shows up over months and never reaches the weights. A ratchet is the missing penalty, written down where the build can see it.

## Sane Defaults

When the user has no opinion, use these. They're chosen to be met by most codebases on day one.

| Constraint | Default | Why this number |
|------------|---------|-----------------|
| Coverage of changed lines | ≥ 80% | High enough to force a test, low enough to allow a config line |
| Project coverage | today's value, must not fall | No argument needed to adopt |
| Mutation score (if used) | ≥ 60% to start | Typical for a suite never mutated before; 80% is mature |
| Dependency vulnerabilities | nothing at high or above | Below that is mostly noise |
| LCP | ≤ 2500 ms | Core Web Vitals "good" threshold |
| CLS | ≤ 0.1 | Same |
| Accessibility | zero critical or serious axe violations | Moderate and minor are often debatable |
| Exception lifetime | 90 days | Long enough to plan the fix, short enough to remember |
| Ratchet tolerance | 0.5% | Absorbs drift when an unrelated file moves the number |

**State the number and the reason together.** A threshold without a rationale gets deleted by the next person who hits it.

## Escalation Path

Constraints work at three levels of teeth. Start at the first.

1. **Written only.** The file exists and agents read it. Costs nothing, catches honest mistakes, relies on compliance.
2. **Scripted.** An `npm run check` (or `make check`) running the fast checks, wired into the agent's post-edit hook and CI. Deterministic, no new dependency.
3. **Tool-backed.** A dedicated runner handling diff scoping, budgets, ratchets, and guard checks. Use when you maintain more than about thirty lines of check-running shell.

Most projects should stop at 2. **A first run can be floor-only:** the floor guard is diff-only and needs no installs, so enforce it on day one and add numbered dimensions as each tool is installed.

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "We'll add constraints once the code settles" | Code settles around whatever was allowed while it was moving |
| "The tests are the constraints" | Tests you wrote prove you agree with yourself; they say nothing about coverage of new code, dependency risk, or bundle growth |
| "We can't hit 80% coverage" | Then don't set 80%. Set today's number and hold it |
| "This will slow the agent down" | Only if slow checks sit in the fast loop. That's a placement error, not an argument against constraints |
| "I'll remember what our standards are" | The agent won't, and it's writing most of the code |
| "Constraints will block us shipping" | An exception with an owner and a date unblocks you. Deleting the constraint unblocks everyone forever |
| "I'll make a CONSTRAINTS.md, the project's done-doc is old" | Two owners of "done" diverge. Record numbers in the stage file and propose promoting them |

## Red Flags

- The interview ran past four questions, or produced a config the user can't explain
- A budget the codebase fails today, with no plan to reach it
- A number written down with no tool or command behind it
- A checker hand-rolled when a de facto one exists
- Every constraint is checked by the project's own test suite, with none external
- The constraints file changed in the same commit as the feature that was failing
- An exception with no owner, or an expiry more than a year out
- The agent proposed relaxing a threshold instead of fixing the code
- Slow checks in the edit loop and someone has started passing `--no-verify`
- A second "definition of done" created beside one the project already has
- Dependencies installed or project files edited during the Define phase

## Verification

- [ ] `02-constraints.md` exists; every number in it has a stated reason and a checking command
- [ ] The floor is stated and passes on the current codebase without changes (run once, diff-scoped)
- [ ] Every dimension the user picked has a named tool, an install command, and a run command — recorded as plan tasks, not yet installed
- [ ] Each constraint says where it runs, and the fast stage stays under a few seconds
- [ ] At least one constraint is external (not judged by the project's own tests)
- [ ] Measured-only metrics record today's value and a direction
- [ ] Exceptions have an owner and an expiry
- [ ] If the project already owned "done", no competing file was created and a promotion was proposed
- [ ] The user explicitly approved the bar; `STATUS.md` shows stage 4 approved

## See Also

- `interview-me` — the one-question-at-a-time discipline this intake borrows
- `spec-driven-development` — the numbered success criteria these constraints sit beside
- `planning-and-task-breakdown` — where installs, hooks, and the pointer line become tasks
