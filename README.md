# Agentic Coding Skills

**Define and plan before you build. Verify before you call it done.**  
A field-tested workflow for AI coding agents — **24 self-contained skills** covering Define & Planning, Build & Verify, Frontend (zero API testing), and local Codebase/Module Visualization (`show-my-code`), with one saved file per stage so progress survives across sessions.

🇮🇩 [Baca dalam Bahasa Indonesia](README.id.md)

> **Status: v0.2** — 24 skills ready to use. Release & ship skills are planned (see [Roadmap](#roadmap)).  
> Built on [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT) and [felipesalinasr/show-my-code](https://github.com/felipesalinasr/show-my-code) (MIT).

---

## Install

### Option 1 — All-In Cross-OS Installer (24 Skills + Token-Saver Stack)

Clone once and run the all-in installer (requires **Node.js 18+**). It installs all **24 core skills** and optionally sets up **`show-my-code` runtime**, **`rtk`**, **`context-mode`** *(including atomic Antigravity `mcp_config.json` setup)*, and **`agy-fast`** *(Antigravity only)* in best-effort mode — never bundling upstream code and never failing core skills if an optional CLI is missing:

```bash
git clone --depth 1 https://github.com/fadhluibnu/agentic-coding-skills.git
cd agentic-coding-skills

# macOS / Linux / WSL
./install.sh --all --dry-run          # preview first (zero writes)
./install.sh --all                    # install 24 skills + token-saver stack

# Windows PowerShell
.\install.ps1 -All -DryRun            # preview first (zero writes)
.\install.ps1 -All                    # install 24 skills + token-saver stack
```

Common flags (`install.sh` / `node scripts/install.mjs` / `install.ps1`):
- `--agent <list>` / `-Agent`: `antigravity`, `claude`, `codex`, `cursor`, `gemini`, `shared`, or `all` (comma-separated, default `all`)
- `--scope <global|project>` / `-Scope`: install into user-global or project-local folders (default `global`)
- `--workspace <path>` / `-Workspace`: target project directory for `--scope project` and Antigravity `context-mode` MCP config
- `--skip-codemap` · `--skip-rtk` · `--skip-context-mode` · `--skip-agy-fast` · `--skip-token-stack`
- `--dry-run` / `-DryRun`: inspect planned actions with zero writes or external commands

| Component | Agents | How it's configured (best-effort) |
|---|---|---|
| **24 Core Skills** | All | Copies all 24 skill folders (excluding `node_modules/`, preserving unrelated skills) |
| **`show-my-code` runtime** | All | Runs `show-my-code/install.sh --here` (Playwright, GSAP, headless Chromium) |
| **`rtk`** | Claude, Cursor, Codex, Gemini | Installs official `rtk` (`winget` / `brew`) if missing + runs `rtk init -g` |
| **`context-mode`** | Antigravity, Claude, Codex, Gemini, Cursor | Antigravity: installs official npm `context-mode` into a dedicated local prefix + atomically patches `mcp_config.json`. Other agents: registers via agent CLI or prints exact plugin/MCP command |
| **`agy-fast`** | **Antigravity only** | Clones official `INK-Q/agy-fast` into `~/.gemini/config/plugins/agy-fast` (skipped for other agents) |

### Option 2 — Skills Only via `skills` CLI

Works with Claude Code, Antigravity, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, and other `SKILL.md`-compatible agents:

```bash
# Install all 24 skills globally (all projects)
npx skills add fadhluibnu/agentic-coding-skills -g

# Or install into the current project only
npx skills add fadhluibnu/agentic-coding-skills

# Browse available skills first, or install just one
npx skills add fadhluibnu/agentic-coding-skills --list
npx skills add fadhluibnu/agentic-coding-skills --skill define-and-plan
```

Each skill is self-contained, so installing a single skill still includes its own references and helper scripts.

### Option 3 — Claude Code Plugin

```text
/plugin marketplace add fadhluibnu/agentic-coding-skills
/plugin install agentic-coding-skills@agentic-coding-skills
```

### Manual Copy Paths

| Agent | Global skills folder | Per-project folder |
|---|---|---|
| Shared (`skills` CLI, Codex, Cursor, Copilot, Gemini CLI, OpenCode) | `~/.agents/skills/` | `.agents/skills/` |
| Antigravity | `~/.gemini/config/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |

*(Restart or open a new agent session after installing so all 24 skills and MCP configs are loaded.)*

---

### One-Time Setup for `show-my-code` (Optional)

Every install method above **already includes all `show-my-code` skill files** (`SKILL.md`, scripts, templates, fonts). Because package/plugin installers do not run post-install scripts automatically, run this **once** only if you want to render visual codemaps, PNG/SVG images, PDFs, or videos:

| Install method | One-time setup command |
|---|---|
| `npx skills add -g` | `bash ~/.agents/skills/show-my-code/install.sh --here` |
| Antigravity manual copy | `bash ~/.gemini/config/skills/show-my-code/install.sh --here` |
| Claude Code manual copy | `bash ~/.claude/skills/show-my-code/install.sh --here` |
| From a local clone of this repo | `npm run setup:codemap` |

What `install.sh --here` does:
- Installs pinned `playwright` and `gsap` (~25 MB, `--ignore-scripts`) inside the `show-my-code` skill folder.
- Downloads Playwright's headless Chromium (~200 MB) into Playwright's shared cache.
- Requires **Node.js 20+** and **bash** *(on Windows, run inside WSL)*.
- Does **not** require `sudo` or touch your project code.

Verify your setup anytime:

```bash
node ~/.agents/skills/show-my-code/scripts/build.mjs --check
# or from a local clone:
npm run check:codemap
```

> **Video export (optional):** Interactive HTML maps, PNG/SVG images, and `report.pdf` work immediately without `ffmpeg`. To render silent (or custom local-audio) `video.mp4` files, install `ffmpeg` with `libx264`:
> - macOS: `brew install ffmpeg`
> - Ubuntu / Debian / WSL: `sudo apt install ffmpeg`
> - Windows: `winget install Gyan.FFmpeg`
>
> *(Bundled music files are intentionally omitted to keep this repository lightweight; pass `--music <local-audio-file>` if you want background audio.)*

If you never use `show-my-code` (or choose `Codemap: without-codemap`), you can skip this setup completely — the other 23 skills need **zero** extra dependencies (`mutation-runner.js` only needs Node 18+).

---

## Quick Start

Pick the workflow that matches your task:

| Goal | Start with | Then build with |
|---|---|---|
| **Any feature, backend, CLI, or general refactor** | `define-and-plan` | `build-and-verify` |
| **Frontend UI feature/refactor (strictly zero API testing)** | `frontend-define-and-plan` | `frontend-build-and-verify` |
| **Visual architecture / per-module code maps** | `show-my-code` | — |

### Copy-Paste Starter Prompts

**General workflow:**
> Use the **define-and-plan** skill. I want to build *&lt;what you want&gt;*.  
> Use the **define-and-plan** skill (`without-scenario`, `with-codemap`). I want to refactor *&lt;module&gt;*.

**Frontend workflow (Postman `.json` or Markdown `.md` docs, zero API testing):**
> Use the **frontend-define-and-plan** skill (`feature`, `api-integrated`, `with-codemap`). API docs are in `docs/api.postman_collection.json`. I want to build *&lt;what you want&gt;*.  
> Use the **frontend-define-and-plan** skill (`feature`, `mock-only`). I want to slice the UI for *&lt;page&gt;*.  
> Use the **frontend-define-and-plan** skill (`refactor`, `without-scenario`, `with-codemap`). I want to refactor *&lt;module&gt;*.

**Resume anytime:**
> Continue the initiative *&lt;initiative&gt;*.

**Codebase & module mapping (works on repos with 100+ modules):**
> Show my code *(Level 1 domain overview + `modules/INDEX.md`)*  
> Map the module `src/modules/orders` *(Level 2 detail map under `.show-my-code/modules/orders/`)*  
> Rebuild stale module maps in batches *(resumable batch mode, 5–10 modules per batch)*

### Conductor Options (Saved in `STATUS.md`)

Any option omitted from your prompt is asked **one question at a time** via your agent's structured question tool (or plain text if unavailable):

| Option | Values | Applies to | What it controls |
|---|---|---|---|
| **Track** | `with-scenario` · `without-scenario` | All 4 conductors | Include or skip stage 5 (`03-test-scenario.md`) |
| **Codemap** | `with-codemap` · `without-codemap` | All 4 conductors | Load AS-IS `.show-my-code/` maps before stage 3, render a TO-BE blueprint (`.show-my-code/plans/<initiative>/`) at stage 3 for visual logic verification, and refresh AS-IS module maps at build end (`--no-video` default) |
| **Type** | `feature` · `refactor` | `frontend-*` | New UI/flow vs behavior-preserving refactor |
| **Integration** | `api-integrated` · `mock-only` | `frontend-*` | Wire from static `.json`/`.md` API docs (zero leftover mocks) vs UI slicing with local mocks |

---

## What Lands in Your Repo

### Planning & Build Artifacts

```text
docs/initiatives/<initiative>/
├── STATUS.md             progress, options, append-only decisions, open questions, next step
├── 00-idea-refine.md     confirmed intent + chosen direction
├── 01-spec.md            objective, S1…Sn criteria, boundaries (+ API Contract Map for frontend)
├── 02-constraints.md     quality bar: numbers, reasons, and checking commands
├── 03-test-scenario.md   steps, expected results, variants, results (with-scenario track only)
└── 04-plan.md            tasks, review tiers, checkpoints, traceability to S1…Sn
```

Prefer another folder? Add `Initiative artifacts: design/` to your project's `AGENTS.md` or `CLAUDE.md`.

### Codemap Artifacts (`.show-my-code/`)

```text
.show-my-code/
├── scan.json & codemap.json         Level 1 (AS-IS): system/domain overview (6–12 grouped domains)
├── index.html, report.pdf, map.*    interactive HTML map, 1-page PDF, PNG/SVG images
├── plans/<initiative>/              TO-BE Blueprint: planned logic & flows for Stage 3 visual verification
└── modules/
    ├── INDEX.md                     module registry (slug, path, domain, status, updated)
    └── <module-slug>/               Level 2 (AS-IS): detailed internal map per module (6–9 nodes)
```

---

## Complete Skill Catalog (24 Skills)

### 1. Define & Planning (7)

| Skill | Role |
|---|---|
| [`define-and-plan`](skills/define-and-plan/SKILL.md) | Conductor: runs the ordered chain, owns `STATUS.md`, supports `Track` and `Codemap` options |
| [`interview-me`](skills/interview-me/SKILL.md) | Stage 1 — clarifies real intent one question at a time |
| [`idea-refine`](skills/idea-refine/SKILL.md) | Stage 2 — explores options, sets MVP scope and Not-Doing list (`00-idea-refine.md`) |
| [`spec-driven-development`](skills/spec-driven-development/SKILL.md) | Stage 3 — writes spec with numbered criteria `S1…Sn` (`01-spec.md`) |
| [`constraint-driven-development`](skills/constraint-driven-development/SKILL.md) | Stage 4 — locks the quality bar and checking commands (`02-constraints.md`) |
| [`test-scenario`](skills/test-scenario/SKILL.md) | Stage 5 (`with-scenario` only) — defines repeatable live test scenario (`03-test-scenario.md`) |
| [`planning-and-task-breakdown`](skills/planning-and-task-breakdown/SKILL.md) | Stage 6 — breaks spec into small tasks with review tiers (`04-plan.md`) |

### 2. Build & Verify (14)

| Skill | Role |
|---|---|
| [`build-and-verify`](skills/build-and-verify/SKILL.md) | Conductor: executes `04-plan.md` task by task, loads skills by moment, updates `STATUS.md` |
| [`tiered-review`](skills/tiered-review/SKILL.md) | Runs Tier 0/1/2 reviews; includes dependency-free [`mutation-runner.js`](skills/tiered-review/scripts/mutation-runner.js) |
| [`incremental-implementation`](skills/incremental-implementation/SKILL.md) | Delivers changes in thin, verifiable slices |
| [`test-driven-development`](skills/test-driven-development/SKILL.md) | Red-green-refactor loop |
| [`context-engineering`](skills/context-engineering/SKILL.md) | Keeps the right facts loaded per session + detect-and-use Token-Saver Tool Routing (`agy-fast`, `context-mode`, `rtk`) |
| [`source-driven-development`](skills/source-driven-development/SKILL.md) | Verifies library/framework usage against official docs |
| [`api-and-interface-design`](skills/api-and-interface-design/SKILL.md) | Designs stable module boundaries, DTOs, and API contracts |
| [`frontend-ui-engineering`](skills/frontend-ui-engineering/SKILL.md) | Builds accessible, responsive, production-quality UIs |
| [`debugging-and-error-recovery`](skills/debugging-and-error-recovery/SKILL.md) | Systematic root-cause debugging when something fails |
| [`code-review-and-quality`](skills/code-review-and-quality/SKILL.md) | Multi-axis quality review scaled by risk tier |
| [`doubt-driven-development`](skills/doubt-driven-development/SKILL.md) | Independent adversarial review (Tier 2 only) |
| [`code-simplification`](skills/code-simplification/SKILL.md) | Simplifies working code after checks are green |
| [`security-and-hardening`](skills/security-and-hardening/SKILL.md) | Hardens auth, input handling, storage, and Tier 2 changes |
| [`performance-optimization`](skills/performance-optimization/SKILL.md) | Optimizes bottlenecks and Core Web Vitals budgets |

### 3. Frontend Variant — Zero API Testing (2)

| Skill | Role |
|---|---|
| [`frontend-define-and-plan`](skills/frontend-define-and-plan/SKILL.md) | Frontend planning from static Postman `.json` / Markdown `.md` docs — never probes APIs |
| [`frontend-build-and-verify`](skills/frontend-build-and-verify/SKILL.md) | Builds UI slices with mocked API boundaries, zero leftover production mocks, and zero API tests |

### 4. Codebase & Module Visualization (1)

| Skill | Role |
|---|---|
| [`show-my-code`](skills/show-my-code/SKILL.md) | Read-only local HTML maps, PNG/SVG images, 1-page PDF, and optional silent/custom-audio video; supports 2-level maps for 100+ modules |

---

## Three Review Tiers

Review depth follows **the kind of defect a change can cause, not the size of the diff**:

- **Tier 2** — writes/deletes data across ownership boundaries, or decides access or billing. An independent reviewer tries to *break* it in a sandbox copy.
- **Tier 1** — new logic that isn't Tier 2. Gates, invariant tests, up to 20 hand-written mutants, eight-class defect self-read, and a live smoke run.
- **Tier 0** — docs, copy, one-line fixes, mechanical edits. Gates and a diff read.

---

## Updating & Uninstalling

```bash
# Update with skills CLI (re-run show-my-code setup afterward because updates replace skill folders)
npx skills update
bash ~/.agents/skills/show-my-code/install.sh --here

# Update from a git clone
git pull && npm run setup:codemap
```

To uninstall `show-my-code` runtime files, delete the `show-my-code` folder inside your skills directory (and optionally Playwright's browser cache `~/.cache/ms-playwright` if nothing else uses it). Project `.show-my-code/` folders are yours to keep or delete.

---

## What's Different From Upstream

Full provenance, skill by skill: [NOTICE.md](NOTICE.md). Highlights:

- **Conductor + persistent `STATUS.md`:** fixed stage order, append-only decisions, resume protocol, and continuation prompts after every stage.
- **Interactive one-question-at-a-time interviewing** via your agent's structured question tool, best guess first.
- **Mandatory live test scenario (when enabled):** reload, interrupt, and error variants written before coding and re-run after fixes.
- **Risk-tiered review + mutation runner:** independent review reserved for Tier 2; Tier 1 uses repeatable checks and hand-written mutants.
- **Zero-API-testing frontend conductors:** strict contract extraction from Postman `.json` / Markdown `.md` docs with mocked test boundaries and zero leftover production mocks.
- **Lightweight 2-level `show-my-code`:** bundled music removed for a smaller repo; adds Overview, Single Module, and Batch/Refresh modes for 100+ module codebases, integrated optionally via `Codemap: with-codemap | without-codemap`.

## Roadmap

- **Release & ship** — pre-launch checks, staged rollout, and rollback skills.

## Contributing

See [AGENTS.md](AGENTS.md) for the skill format and repository rules. Always run `npm run validate` before opening a pull request.

## License

MIT — see [LICENSE](LICENSE). Built on [agent-skills](https://github.com/addyosmani/agent-skills) by Addy Osmani (MIT) and [show-my-code](https://github.com/felipesalinasr/show-my-code) by Felipe Salinas (MIT); see [NOTICE.md](NOTICE.md).
