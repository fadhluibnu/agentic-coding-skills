# Spec: Token-Saver Stack & All-In Installer

## Objective

Provide a cross-OS, multi-agent all-in installer (`install.sh` for macOS/Linux/WSL and `install.ps1` for Windows PowerShell, backed by one dependency-free Node.js 18+ engine in `scripts/install.mjs`) that installs all 24 `agentic-coding-skills` plus the token-saving stack (`rtk`, `context-mode` including atomic Antigravity MCP configuration, `agy-fast` for Antigravity, and optional `show-my-code` runtime) in best-effort mode, paired with agent-neutral **Token-Saver Tool Routing** inside `context-engineering` and brief references in the four conductors.

Target users: public and personal users of **Antigravity, Claude Code, Codex, Cursor, and Gemini CLI** on **Windows, macOS, and Linux**.

## Success Criteria

- **S1.** `scripts/install.mjs` (Node.js 18+, zero npm dependencies) copies all 24 skill directories from `skills/` into each targeted agent's skills folder (`antigravity` → `~/.gemini/config/skills`, `claude` → `~/.claude/skills`, `shared`/`codex`/`cursor`/`gemini` → `~/.agents/skills`; or `<workspace>/.claude/skills` / `<workspace>/.agents/skills` when `--scope project` is set), never deleting unrelated existing skills and never copying any `node_modules/` directory.
- **S2.** `scripts/install.mjs` supports `--all`, `--agent <antigravity|claude|codex|cursor|gemini|shared|all>` (comma-separated or repeated), `--scope <global|project>`, `--workspace <path>`, `--skip-codemap`, `--skip-rtk`, `--skip-context-mode`, `--skip-agy-fast`, `--skip-token-stack`, `--dry-run`, and `--help`; unknown flags or invalid option values exit non-zero with a clear usage error.
- **S3.** When `--dry-run` is passed, `scripts/install.mjs` performs zero filesystem mutations and executes zero external commands/installers, prints the planned actions per component, and exits `0`.
- **S4.** `scripts/lib/antigravity-mcp.mjs` configures `context-mode` for Antigravity by resolving `context-mode/server.mjs` from a dedicated local prefix (`%LOCALAPPDATA%\AntigravityContextMode\node_modules` on Windows, `~/.local/share/antigravity-context-mode/node_modules` on macOS/Linux, or an explicit override path), atomically writing/updating `~/.gemini/config/mcp_config.json` (global, key `context-mode-<slug>`) or `<workspace>/.agents/mcp_config.json` (project, key `context-mode-project`) with `{ command: process.execPath, args: [server, "--agent", "vscode", "--workspace-folder", cwd], cwd }`, succeeding idempotently on matching re-runs, and refusing to overwrite conflicting entries or invalid JSON.
- **S5.** Optional components (`show-my-code` runtime, `rtk`, `context-mode`, `agy-fast`) execute in best-effort mode: `agy-fast` runs only when `antigravity` is targeted; missing prerequisites (`bash`, `winget`/`brew`, agent CLI) mark that component `skipped` with an actionable manual command without failing the 24-skill core install; a final summary table reports every component's outcome (`installed` / `already configured` / `skipped` / `failed`).
- **S6.** Thin OS wrappers `install.sh` (POSIX/macOS/Linux/WSL) and `install.ps1` (Windows PowerShell 5.1+) check that `node` (≥18) is available (printing a clear install hint and exiting non-zero if missing) and forward all arguments cleanly to `scripts/install.mjs`.
- **S7.** `skills/context-engineering/SKILL.md` adds an agent-neutral **Token-Saver Tool Routing** section (detect-and-use priority for `agy-fast`, `context-mode`, and `rtk` with safe fallback to built-in tools) while staying under 500 lines, and `define-and-plan`, `build-and-verify`, `frontend-define-and-plan`, and `frontend-build-and-verify` each add a concise pointer without altering existing stage orders or rules.
- **S8.** Automated unit tests in `scripts/test/installer.test.mjs` (run via `npm test` using `node --test`) verify flag parsing, agent path resolution, `--dry-run` output across OS/agent combinations, skill copying (excluding `node_modules/`), and `antigravity-mcp.mjs` (fresh write, idempotent re-run, conflicting entry refusal, corrupt JSON refusal, project vs global scope).
- **S9.** `package.json` defines `"test": "node --test scripts/test/*.test.mjs"` and `"install:all": "node scripts/install.mjs --all"`, and `README.md`, `README.id.md`, and `NOTICE.md` document the all-in installer (`install.sh` / `install.ps1`), per-agent matrix, and upstream references without bundling upstream code.
- **S10.** `npm run validate` exits `0` (`24 skills checked — 0 error(s), 0 warning(s)` and `0 problem(s)` in link checks) and `npm test` exits `0` with all unit tests passing.

## Tech Stack

- **Runtime:** Node.js ≥ 18 (ESM `.mjs` for new installer modules, zero external npm dependencies; existing `scripts/validate-*.js` stay CommonJS)
- **OS Wrappers:** POSIX `sh`/`bash` (`install.sh`) and Windows PowerShell 5.1+ (`install.ps1`)
- **Test Runner:** Built-in `node --test` (Node 18+ standard library)
- **External Upstream Tools (invoked, never bundled):**
  - `rtk-ai/rtk` (MIT) — installed via `winget` / `brew` / official `install.sh` + `rtk init -g`
  - `mksglu/context-mode` (Elastic-2.0) — installed via agent CLI (`claude`, `codex`, `gemini`) or official npm package `context-mode` for Antigravity
  - `INK-Q/agy-fast` — installed via official `install.sh` / `install.ps1` / `git clone` for Antigravity only
  - `felipesalinasr/show-my-code` (MIT, already integrated) — runtime setup via `install.sh --here`

## Commands

```bash
# Validate all 24 skills and relative links
npm run validate

# Run installer & MCP helper unit tests
npm test

# Dry-run all-in installer (no writes, no external commands)
node scripts/install.mjs --all --dry-run

# All-in install (POSIX / WSL)
./install.sh --all

# All-in install (Windows PowerShell)
.\install.ps1 -All
```

## Project Structure

```text
install.sh                          # Thin POSIX/WSL wrapper → node scripts/install.mjs
install.ps1                         # Thin PowerShell 5.1+ wrapper → node scripts/install.mjs
scripts/
├── install.mjs                     # CLI entry point for all-in installer
├── lib/
│   ├── installer.mjs               # Pure/testable flag parsing, agent path map, plan builder, skill copy
│   ├── antigravity-mcp.mjs         # Atomic mcp_config.json configurator for Antigravity context-mode
│   └── skill-lint.js               # Existing skill linter (unchanged)
├── test/
│   └── installer.test.mjs          # Unit tests (node --test)
├── validate-skills.js              # Existing validator (unchanged)
└── validate-links.js               # Existing validator (unchanged)
skills/
├── context-engineering/SKILL.md    # + Token-Saver Tool Routing section
├── define-and-plan/SKILL.md        # + brief pointer to Token-Saver Routing
├── build-and-verify/SKILL.md       # + brief pointer to Token-Saver Routing
├── frontend-define-and-plan/SKILL.md  # + brief pointer to Token-Saver Routing
└── frontend-build-and-verify/SKILL.md # + brief pointer to Token-Saver Routing
```

## Code Style

- Zero third-party dependencies in `scripts/` (Node built-ins only: `node:fs`, `node:fs/promises`, `node:path`, `node:os`, `node:child_process`, `node:crypto`).
- Pure functions separated from side-effecting exec/fs calls so tests never touch the user's real `$HOME` or network.
- Atomic file writes for `mcp_config.json` (write temp file with `flag: 'wx'` + `rename` + cleanup in `finally`).
- Example of clean result shape for every installer step:
  ```js
  // { component: 'rtk', status: 'skipped', detail: 'winget not found — run: winget install rtk-ai.rtk' }
  ```

## Testing Strategy

- **Unit tests (`node --test`):** run in isolated `fs.mkdtempSync()` directories — test CLI argument parsing, error cases, agent directory mapping (global + project), skill copying (including `node_modules/` exclusion and preserving unrelated skills), `--dry-run` zero-mutation guarantee, and all `antigravity-mcp.mjs` branches (fresh create, idempotent re-run, conflict refusal, corrupt JSON refusal).
- **Static & syntax verification:** `npm run validate`, `node --check scripts/install.mjs`, PowerShell syntax check (`[System.Management.Automation.Language.Parser]::ParseFile`) for `install.ps1`, and `bash -n install.sh` (if bash is available).
- **No live network or real `$HOME` mutations in tests.**

## Boundaries

- **Always:** run `npm run validate` and `npm test` before closing any task; keep all skills agent-neutral (`AGENTS.md` Rule #5) and self-contained (`AGENTS.md` Rule #1); never hardcode local machine paths (`AGENTS.md` Rule #2).
- **Ask first:** changing `AGENTS.md`, modifying `scripts/validate-*.js`, or bumping `package.json` version / committing / pushing.
- **Never:** bundle upstream source code from `context-mode` (Elastic-2.0), `rtk`, or `agy-fast`; overwrite conflicting user `mcp_config.json` entries silently; run `sudo` or auto-install OS package managers (WSL, Homebrew, Node.js); commit `node_modules/`.

## Out of Scope

- Creating a 25th skill.
- Forking or bundling `context-mode`, `rtk`, or `agy-fast` source code.
- Auto-installing OS prerequisites (WSL, Homebrew, Node.js, ffmpeg).
- Automated git commits or pushes.

## Open Questions

- None blocking approval.
