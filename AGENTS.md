# AGENTS.md

Rules for AI agents and people working **on this repository**. (Using the skills in your own project? See [README.md](README.md).)

## What this repo is

A set of installable agent skills (`skills/<name>/SKILL.md`) that run a repeatable workflow for AI-assisted software work. Version 0.1 covers **Define & Planning** and **Build & Verify**. See [NOTICE.md](NOTICE.md) for what is derived from upstream and what is original.

## Layout

```
skills/<name>/SKILL.md          required — the skill
skills/<name>/references/       optional — material loaded on demand, used by this skill only
skills/<name>/*.md              optional — supporting files, used by this skill only
skills/<name>/scripts/          optional — runnable helpers (dependency-free; see rule 7)
.claude-plugin/                 Claude Code plugin + marketplace manifests
scripts/                        validators (run with `npm run validate`)
```

## Skill format

Every `SKILL.md` has YAML frontmatter and standard sections.

```yaml
---
name: skill-name            # lowercase-hyphen; must equal the directory name
description: <what it does>. Use when <trigger conditions>.   # ≤ 1024 chars
---
```

- The description says **what** and **when**. Do not put process steps in it — agents may follow the summary instead of the skill.
- Required headings: `## Overview`, `## When to Use`, `## Common Rationalizations`, `## Red Flags`, `## Verification`.
- Keep `SKILL.md` under 500 lines; move bulk into a supporting file one level deep.
- Process over knowledge: steps an agent can follow, not essays. Specific commands, not "make sure it works".

## Hard rules

1. **Every skill is self-contained.** `npx skills add <repo> --skill <name>` copies only `skills/<name>/`. A relative link that leaves that folder breaks for the user. `scripts/validate-links.js` enforces it. Refer to other skills **by name**, never by path.
2. **No project-specific content.** No product names, internal hostnames, ports, account names, ticket ids, or file paths from any one project. Generalise the lesson, drop the incident.
3. **Do not reference skills this repo doesn't ship.** If a skill mentions another by name (`` `x` skill``), `x` must exist in `skills/`; the validator warns otherwise.
4. **Keep attribution current.** A new skill derived from upstream gets a row in [NOTICE.md](NOTICE.md). Never remove the upstream copyright from [LICENSE](LICENSE).
5. **Agent-neutral wording.** Name Claude Code tools only as examples ("the structured question tool, e.g. `AskUserQuestion` in Claude Code") and always give the fallback for agents without them.
6. **A skill that changes the user's project must say so.** Anything that installs, edits, or deletes must be gated behind an explicit user approval in the skill text.
7. **Shared material is copied, never linked.** When two skills need the same reference file, each gets its own copy (e.g. `security-checklist.md`, `review-tiers.md`). `scripts/validate-links.js` fails if copies differ — change every copy together. A tier definition therefore lives in two places on purpose.
8. **Bundled scripts are dependency-free and proven.** No `npm install` for the user; Node 18+ at most. A script ships only with a test run that shows its behavior, including failure paths.

## Before you commit

```bash
npm run validate     # SKILL.md structure + relative links; must exit 0
```

CI runs the same command on every push and pull request.

## Versioning

Semantic versioning, recorded in three places that must match: `package.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`. Renaming a skill is a breaking change; adding one is a minor change.
