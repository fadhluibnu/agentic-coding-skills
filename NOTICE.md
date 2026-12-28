# Notice and Attribution

Agentic Coding Skills builds on **[agent-skills](https://github.com/addyosmani/agent-skills)** by Addy Osmani (MIT License, Copyright (c) 2025 Addy Osmani). Many skills here began as copies of upstream skills, some unchanged and some adapted. Upstream's copyright and permission notice is kept in [LICENSE](LICENSE), as the MIT License requires.

Derived from agent-skills v0.6.9 (commit `be4e44a`).

This project is not affiliated with or endorsed by Addy Osmani.

## Provenance, skill by skill

"Lines" counts changed lines against upstream's `SKILL.md` (added / removed).

### Define & Planning

| Skill | Origin | What changed |
|---|---|---|
| `define-and-plan` | **Original** | The conductor: fixed six-stage chain, file layout, `STATUS.md`, resume protocol, continuation prompt, optional `Codemap` (`with-codemap` / `without-codemap`) |
| `frontend-define-and-plan` | **Original** | Frontend-optimized conductor: UI/state/contract planning from Postman `.json` or Markdown `.md` API docs with zero manual API probing, optional `Codemap` |
| `interview-me` | Adapted from upstream | Questions go through the agent's structured question tool, one per call, best guess as the first option; read-before-ask step; asks in the user's language; result stored as the first section of the stage file; references to skills outside this repo removed |
| `idea-refine` | Adapted from upstream; `examples.md`, `frameworks.md`, `refinement-criteria.md` copied unchanged | Standard section structure; consumes the confirmed intent instead of re-asking; output lands in the stage file; the helper script was dropped |
| `spec-driven-development` | Adapted from upstream | Scoped to Scope Check + Specify; numbered success criteria (S1…Sn) that later stages trace to; planning moved after constraints and the test scenario; capability map stored in the spec |
| `constraint-driven-development` | Adapted from upstream; `references/floor-guard.md` copied unchanged | Decide-and-record only (installs become plan tasks); never creates a second owner of "done"; two questions when a bar already exists; per-initiative constraints file |
| `test-scenario` | **Original** | Live-scenario document format, mandatory variants, findings format, browser-automation notes |
| `planning-and-task-breakdown` | Adapted from upstream | Plan lives with the initiative; traceability to criteria and scenario; tasks pulled in from the constraints and scenario stages; a review tier per task. `references/review-tiers.md` is **original** |

### Build & Verify

| Skill | Origin | Lines | What changed |
|---|---|---|---|
| `build-and-verify` | **Original** | — | The conductor: task loop, which skills to load when, Build progress in `STATUS.md`, live-scenario finish, continuation prompt, optional `Codemap` refresh |
| `frontend-build-and-verify` | **Original** | — | Frontend-optimized conductor: builds UI slices from Postman `.json`/`.md` API docs with mocked boundaries and strictly zero API testing, optional `Codemap` refresh |
| `tiered-review` | **Original** | — | Carrying out the three tiers; the eight-class defect checklist; invariant tests; hand mutation; the Tier 2 reviewer procedure. Includes `scripts/mutation-runner.js` (original). Its `references/review-tiers.md` is an identical copy of the planning skill's |
| `doubt-driven-development` | Adapted from upstream | +27 / −10 | Runs only at Tier 2; cross-model offer through the question tool; reviewer told to mutate; references to personas, slash commands, and the orchestration document removed |
| `code-review-and-quality` | Adapted from upstream | +11 / −2 | Added "Review Depth by Tier"; shared checklists moved inside the skill |
| `incremental-implementation` | Upstream, small changes | +2 / −2 | Commit step follows the project's commit policy; definition-of-done pointer retargeted to the constraints stage |
| `test-driven-development` | Upstream, small changes | +2 / −2 | Testing-patterns reference moved inside the skill; browser tips point to `test-scenario` |
| `frontend-ui-engineering` | Upstream, small changes | +1 / −1 | Accessibility checklist moved inside the skill |
| `api-and-interface-design` | Upstream, small changes | +1 / −1 | Pointer to a skill not in this repo replaced by inline deprecation guidance |
| `security-and-hardening` | Upstream, small changes | +5 / −5 | Security checklist moved inside the skill; pointer to a skill not in this repo removed |
| `performance-optimization` | Upstream, small changes | +2 / −2 | Performance checklist moved inside the skill |
| `context-engineering` | Adapted from upstream | +14 / −0 | Added agent-neutral detect-and-use Token-Saver Tool Routing (`agy-fast`, `context-mode`, `rtk` with safe fallback) |
| `source-driven-development` | Upstream, **unchanged** | 0 / 0 | — |
| `debugging-and-error-recovery` | Upstream, **unchanged** | 0 / 0 | — |
| `code-simplification` | Upstream, **unchanged** | 0 / 0 | — |

The shared checklists (`testing-patterns.md`, `accessibility-checklist.md`, `security-checklist.md`, `performance-checklist.md`) are copied **unchanged** from upstream's top-level `references/` into each skill that links to them, so a single-skill install stays complete. A repository check keeps the copies identical.

### Visualization

| Skill | Origin | What changed |
|---|---|---|
| `show-my-code` | Adapted from [felipesalinasr/show-my-code](https://github.com/felipesalinasr/show-my-code) (MIT, Copyright (c) 2026 Felipe Salinas) | Bundled music files (`assets/music/*.m4a`) removed for a lightweight distribution (`DEFAULT_MUSIC = 'none'`); `SKILL.md` adapted to this repository's required section headings and extended with a 2-level hierarchy (`modules/INDEX.md` + `modules/<module-slug>/`) for 100+ module repos (Overview, Single Module, and Batch/Refresh modes). Bundled fonts remain OFL-1.1; see `skills/show-my-code/THIRD_PARTY_NOTICES.md`. |

### Repository tooling

`scripts/lib/skill-lint.js` and `scripts/validate-skills.js` are adapted from upstream; `scripts/validate-links.js`, `scripts/install.mjs`, `scripts/lib/installer.mjs`, `scripts/lib/antigravity-mcp.mjs`, `install.sh`, and `install.ps1` are original.

### External tools invoked by the all-in installer (not bundled)

The optional `--all` installer invokes official upstream packages/installers on the user's machine and **never bundles** their source code or binaries in this repository:

- **[rtk-ai/rtk](https://github.com/rtk-ai/rtk)** (MIT) — terminal output compressor CLI and agent hooks
- **[mksglu/context-mode](https://github.com/mksglu/context-mode)** (Elastic-2.0) — MCP server for sandboxed output indexing/search (installed from npm for Antigravity, or via native agent CLIs)
- **[INK-Q/agy-fast](https://github.com/INK-Q/agy-fast)** — Antigravity batching MCP plugin (invoked only when `antigravity` is targeted)
