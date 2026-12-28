# Implementation Plan: Token-Saver Stack & All-In Installer

Initiative: token-saver-stack · Track: without-scenario · Codemap: without-codemap · Spec: 01-spec.md · Bar: 02-constraints.md · Scenario: n/a (without-scenario track)

## Overview

Implement a dependency-free Node.js 18+ all-in installer (`scripts/install.mjs` backed by modular libraries `scripts/lib/antigravity-mcp.mjs` and `scripts/lib/installer.mjs`), wrapped by thin `install.sh` (macOS/Linux/WSL) and `install.ps1` (Windows PowerShell 5.1+) entry points, plus agent-neutral **Token-Saver Tool Routing** in `skills/context-engineering/SKILL.md` and brief pointers in the four conductors (`define-and-plan`, `build-and-verify`, `frontend-define-and-plan`, `frontend-build-and-verify`). All upstream tools (`rtk`, `context-mode`, `agy-fast`, `show-my-code` runtime) are invoked best-effort via official mechanisms and never bundled.

## Architecture Decisions

- **Unified Node.js core + thin OS wrappers:** keeps one source of truth for flags, path mapping, atomic JSON writes, and `--dry-run`, eliminating Bash/PowerShell drift.
- **Official npm `context-mode` for Antigravity:** installs into a dedicated local prefix (`%LOCALAPPDATA%\AntigravityContextMode` on Windows, `~/.local/share/antigravity-context-mode` on POSIX) and atomically configures `mcp_config.json` with `--agent vscode --workspace-folder <cwd>` — avoids bundling Elastic-2.0 source code or hardcoding local machine paths.
- **Best-effort optional stack:** missing prerequisites skip individual components with actionable manual instructions and never fail the 24-skill core install.
- **No 25th skill:** Token-Saver Routing lives in `context-engineering` and is referenced concisely from the 4 conductors.

## Task List

### Phase 1: Core Installer & Antigravity MCP Configurator

#### Task 1: Build `scripts/lib/antigravity-mcp.mjs` and its unit tests
- [x] **Task 1: Build `scripts/lib/antigravity-mcp.mjs` and its unit tests** — **Tier 2a**

**Description:** Create the dependency-free ESM helper that resolves the local `context-mode` module prefix per OS (Windows `%LOCALAPPDATA%\AntigravityContextMode\node_modules`, POSIX `~/.local/share/antigravity-context-mode/node_modules`, or an explicit override), validates the workspace directory and `context-mode/server.mjs` existence, and atomically creates/updates `~/.gemini/config/mcp_config.json` (global, key `context-mode-<slug>`) or `<workspace>/.agents/mcp_config.json` (project, key `context-mode-project`). Write unit tests in `scripts/test/installer.test.mjs` covering fresh write, idempotent re-run, conflicting entry refusal, corrupt JSON refusal, and global vs project scope.

**Satisfies:** S4, S8, S10

**Acceptance criteria:**
- [ ] Fresh write creates valid JSON with `{ command: process.execPath, args: [server, "--agent", "vscode", "--workspace-folder", cwd], cwd }` using atomic temp-file + rename (`flag: "wx"`).
- [ ] Re-running with the identical configuration returns `{ status: "already configured" }` without error or corruption.
- [ ] Conflicting server entry or malformed existing `mcp_config.json` throws a descriptive error and leaves the original file byte-for-byte untouched.

**Verification:**
- [ ] `node --check scripts/lib/antigravity-mcp.mjs`
- [ ] `node --test scripts/test/installer.test.mjs`

**Dependencies:** None

**Files likely touched:**
- `scripts/lib/antigravity-mcp.mjs`
- `scripts/test/installer.test.mjs`

**Estimated scope:** S (2 files)

**Review tier:** **2a** — writes/modifies user-owned MCP configuration files (`mcp_config.json`); wrong merge or overwrite could break existing user MCP servers — trigger: file writes to `~/.gemini/config/mcp_config.json` / `.agents/mcp_config.json`.

**Needs approval:** none

---

#### Task 2: Build `scripts/lib/installer.mjs` (flags, paths, dry-run planner, skill copier) and unit tests
- [x] **Task 2: Build `scripts/lib/installer.mjs` and unit tests** — **Tier 2a**

**Description:** Create the pure/testable installer core module: CLI argument parser (`--all`, `--agent`, `--scope`, `--workspace`, `--context-mode-modules`, `--skip-codemap`, `--skip-rtk`, `--skip-context-mode`, `--skip-agy-fast`, `--skip-token-stack`, `--dry-run`, `--help`), agent destination path resolver (`antigravity`, `claude`, `codex`, `cursor`, `gemini`, `shared`, `all` for both `global` and `project` scopes), dry-run plan builder, and safe recursive skill copier that copies all 24 skill directories while excluding `node_modules/` and preserving unrelated existing skills. Extend `scripts/test/installer.test.mjs` to test every branch in isolated temp directories.

**Satisfies:** S1, S2, S3, S8, S10

**Acceptance criteria:**
- [ ] Unknown flags or invalid `--agent` / `--scope` values return/throw a clear usage error (non-zero exit).
- [ ] Skill copier copies all 24 skill directories, skips any `node_modules/` subtree, and leaves pre-existing unrelated directories in the destination untouched.
- [ ] Dry-run plan accurately reflects OS/agent matrix (`agy-fast` included only when `antigravity` is targeted) with zero filesystem writes.

**Verification:**
- [ ] `node --check scripts/lib/installer.mjs`
- [ ] `node --test scripts/test/installer.test.mjs`

**Dependencies:** Task 1

**Files likely touched:**
- `scripts/lib/installer.mjs`
- `scripts/test/installer.test.mjs`

**Estimated scope:** M (2 files)

**Review tier:** **2a** — writes and replaces directories inside user-owned global/project skills folders; a bug could delete unrelated user skills — trigger: recursive directory copy/replace under user skills folders.

**Needs approval:** none

---

#### Task 3: Build `scripts/install.mjs` CLI orchestrator (best-effort stack + summary)
- [x] **Task 3: Build `scripts/install.mjs` CLI orchestrator** — **Tier 1**

**Description:** Create the executable CLI entry point `scripts/install.mjs` that validates Node ≥ 18, parses flags via `scripts/lib/installer.mjs`, handles `--help` and `--dry-run` (zero writes, zero external executions), copies the 24 core skills, and runs optional components (`show-my-code` runtime, `rtk`, `context-mode` including Antigravity npm + `antigravity-mcp.mjs`, and `agy-fast` for Antigravity) in best-effort mode using safe `execFileSync`/`spawnSync` calls (checking prerequisites first, marking missing prerequisites `skipped` with exact manual commands), then prints a clear final summary table.

**Satisfies:** S2, S3, S5, S10

**Acceptance criteria:**
- [ ] `node scripts/install.mjs --all --dry-run` exits `0`, prints planned actions for all components, and performs zero writes or external commands.
- [ ] Missing prerequisites (`bash`, `winget`/`brew`, agent CLI) result in `skipped` + manual hint without failing core skill installation.
- [ ] `agy-fast` is only scheduled/executed when `antigravity` is in the targeted agents.

**Verification:**
- [ ] `node --check scripts/install.mjs`
- [ ] `node scripts/install.mjs --help`
- [ ] `node scripts/install.mjs --all --dry-run`
- [ ] `node --test scripts/test/installer.test.mjs`

**Dependencies:** Task 1, Task 2

**Files likely touched:**
- `scripts/install.mjs`
- `scripts/test/installer.test.mjs`

**Estimated scope:** M (2 files)

**Review tier:** **1** — new branching CLI orchestration and best-effort error handling (delegates user-file writes to Tier 2a helpers in Tasks 1–2) — trigger: CLI command dispatch and prerequisite detection branches.

**Needs approval:** none

---

### Checkpoint 1: Core Installer Engine (After Tasks 1–3)
- [x] `node --check` passes on `scripts/install.mjs`, `scripts/lib/installer.mjs`, and `scripts/lib/antigravity-mcp.mjs`
- [x] `node --test scripts/test/installer.test.mjs` passes 100% with zero real `$HOME` writes or network calls
- [x] `node scripts/install.mjs --all --dry-run` exits `0` with accurate plan output
- [x] Review with the user before proceeding to Phase 2

---

### Phase 2: Cross-OS Wrappers & Skill-Level Token-Saver Routing

#### Task 4: Add `install.sh`, `install.ps1`, and `package.json` scripts
- [x] **Task 4: Add `install.sh`, `install.ps1`, and `package.json` scripts** — **Tier 1**

**Description:** Create thin wrapper `install.sh` (POSIX/macOS/Linux/WSL) and `install.ps1` (Windows PowerShell 5.1+ compatible, mapping PowerShell-style switches like `-All`, `-DryRun`, `-Agent`, `-Scope`, `-Workspace`, `-SkipCodemap`, `-SkipRtk`, `-SkipContextMode`, `-SkipAgyFast`, `-SkipTokenStack` as well as `--*` pass-through args) that verify `node` ≥ 18 is installed and forward arguments to `scripts/install.mjs`. Add `"test": "node --test scripts/test/*.test.mjs"` and `"install:all": "node scripts/install.mjs --all"` to `package.json`.

**Satisfies:** S6, S9

**Acceptance criteria:**
- [ ] `install.sh` passes `bash -n install.sh` (or `sh -n`), checks Node ≥ 18, and forwards all arguments safely (`"$@"`).
- [ ] `install.ps1` passes Windows PowerShell 5.1 `Parser::ParseFile` with 0 errors and `powershell -NoProfile -ExecutionPolicy Bypass -File install.ps1 -All -DryRun` exits `0`.
- [ ] `npm test` runs `node --test scripts/test/*.test.mjs` and exits `0`; `package.json` keeps zero `dependencies`/`devDependencies`.

**Verification:**
- [ ] `powershell -NoProfile -Command "$e=$null; [System.Management.Automation.Language.Parser]::ParseFile('install.ps1',[ref]$null,[ref]$e) | Out-Null; if($e.Count){$e; exit 1}"`
- [ ] `powershell -NoProfile -ExecutionPolicy Bypass -File install.ps1 -All -DryRun`
- [ ] `bash -n install.sh`
- [ ] `npm test`

**Dependencies:** Task 3

**Files likely touched:**
- `install.sh`
- `install.ps1`
- `package.json`

**Estimated scope:** S (3 files)

**Review tier:** **1** — cross-OS wrapper argument forwarding and Node version preflight logic — trigger: shell/PowerShell arg parsing and exit-code propagation.

**Needs approval:** none

---

#### Task 5: Add agent-neutral Token-Saver Tool Routing to `context-engineering` and 4 conductors
- [x] **Task 5: Add Token-Saver Tool Routing to `context-engineering` and 4 conductors** — **Tier 0**

**Description:** Add a concise, agent-neutral **Token-Saver Tool Routing** section to `skills/context-engineering/SKILL.md` (detect-and-use priority for `agy-fast`, `context-mode`, and `rtk` with safe fallback to built-in tools, keeping total length ≤ 500 lines). Add a brief pointer to `context-engineering`'s Token-Saver Tool Routing in `skills/define-and-plan/SKILL.md`, `skills/build-and-verify/SKILL.md`, `skills/frontend-define-and-plan/SKILL.md`, and `skills/frontend-build-and-verify/SKILL.md` without altering stage orders or workflow contracts.

**Satisfies:** S7, S10

**Acceptance criteria:**
- [ ] `skills/context-engineering/SKILL.md` includes detect-and-use guidance for `agy-fast`, `context-mode`, and `rtk` plus explicit fallback when absent, and stays ≤ 500 lines.
- [ ] All 4 conductors reference the token-saver routing cleanly with zero dead skill references.
- [ ] `npm run validate` exits `0` with `24 skills checked — 0 error(s), 0 warning(s)` and `0 problem(s)`.

**Verification:**
- [ ] `npm run validate`
- [ ] Line-count check from `02-constraints.md` (every touched `SKILL.md` ≤ 500 lines)

**Dependencies:** None (can run after Checkpoint 1)

**Files likely touched:**
- `skills/context-engineering/SKILL.md`
- `skills/define-and-plan/SKILL.md`
- `skills/build-and-verify/SKILL.md`
- `skills/frontend-define-and-plan/SKILL.md`
- `skills/frontend-build-and-verify/SKILL.md`

**Estimated scope:** S (5 files, small targeted edits)

**Review tier:** **0** — skill markdown documentation only; no executable code — trigger: `.md` edits under `skills/*/SKILL.md` validated by `npm run validate`.

**Needs approval:** none

---

### Checkpoint 2: Wrappers & Skills (After Tasks 4–5)
- [x] `npm run validate` exits `0` (0 errors, 0 warnings)
- [x] `npm test` exits `0`
- [x] `install.ps1` and `install.sh` syntax checks pass and `-All -DryRun` exits `0`
- [x] Review with the user before proceeding to Phase 3

---

### Phase 3: Documentation & Final Verification

#### Task 6: Update `README.md`, `README.id.md`, and `NOTICE.md`
- [x] **Task 6: Update `README.md`, `README.id.md`, and `NOTICE.md`** — **Tier 0**

**Description:** Update `README.md` and `README.id.md` to highlight the new all-in installer (`./install.sh --all` / `.\install.ps1 -All`, plus `--agent`, `--scope`, `--skip-*`, `--dry-run`), document the per-agent token-saver stack matrix (`rtk`, `context-mode` including Antigravity MCP config, `agy-fast`, `show-my-code`), and update `NOTICE.md` with provenance for `context-engineering` and references to upstream tools invoked by the installer (noting none are bundled).

**Satisfies:** S9, S10

**Acceptance criteria:**
- [ ] `README.md` and `README.id.md` document all-in installation for Windows, macOS, and Linux across all 5 target agents with zero broken relative links.
- [ ] `NOTICE.md` accurately reflects the `context-engineering` update and notes that `rtk`, `context-mode`, and `agy-fast` are external upstreams invoked by the installer, not bundled.

**Verification:**
- [ ] `npm run validate`
- [ ] Relative markdown link check on `README.md` and `README.id.md`

**Dependencies:** Task 4, Task 5

**Files likely touched:**
- `README.md`
- `README.id.md`
- `NOTICE.md`

**Estimated scope:** S (3 files)

**Review tier:** **0** — documentation and attribution text only — trigger: root `.md` files only.

**Needs approval:** none

---

#### Task 7: Run full verification gates from `02-constraints.md` and confirm S1…S10 traceability
- [x] **Task 7: Run full verification gates and confirm S1…S10 traceability** — **Tier 0**

**Description:** Execute every checking command recorded in `02-constraints.md` on the final tree (`npm run validate`, `npm test`, zero-deps check, `node --check`, PowerShell parser check, `bash -n`, `--all --dry-run`, `SKILL.md` line-count check, README link check) and inspect `git diff` against the Floor rules (no stubs, no skipped tests, no local paths, no upstream code bundled, no `node_modules/`).

**Satisfies:** S1, S2, S3, S4, S5, S6, S7, S8, S9, S10

**Acceptance criteria:**
- [ ] Every row in `02-constraints.md` "Enforced With Numbers" passes with exit code `0`.
- [ ] Diff audit confirms all Floor rules hold.
- [ ] Every criterion `S1…S10` traces to completed tasks and verified gate evidence.

**Verification:**
- [ ] All commands in `02-constraints.md`

**Dependencies:** Task 1–6

**Files likely touched:**
- `docs/initiatives/token-saver-stack/STATUS.md`

**Estimated scope:** XS (verification only)

**Review tier:** **0** — verification run and status update only — trigger: no production code changes.

**Needs approval:** none

---

### Checkpoint 3: Complete
- [x] All criteria `S1…S10` met and verified via `02-constraints.md` gates
- [x] `STATUS.md` updated to `Verified — ready for the user's release decision`
- [x] Ready for user's commit/push decision

## Traceability

| Criterion | Tasks | Verification gate |
|---|---|---|
| S1 (24-skill copy, exclude `node_modules/`, preserve unrelated) | 2, 7 | `npm test` (`installer.test.mjs`) |
| S2 (CLI flags & invalid-flag errors) | 2, 3, 7 | `npm test` + `node scripts/install.mjs --help` |
| S3 (`--dry-run` zero writes & zero execs) | 2, 3, 7 | `npm test` + `node scripts/install.mjs --all --dry-run` |
| S4 (`antigravity-mcp.mjs` atomic write, idempotent, conflict/corrupt refusal) | 1, 7 | `npm test` (`installer.test.mjs`) |
| S5 (best-effort stack, `agy-fast` Antigravity-only, summary table) | 3, 7 | `npm test` + `--all --dry-run` |
| S6 (thin wrappers `install.sh` & `install.ps1` + Node ≥ 18 check) | 4, 7 | PowerShell `Parser::ParseFile`, `install.ps1 -All -DryRun`, `bash -n install.sh` |
| S7 (`context-engineering` Token-Saver Routing ≤ 500 lines + 4 conductors) | 5, 7 | `npm run validate` + `SKILL.md` line-count check |
| S8 (automated unit test suite) | 1, 2, 3, 7 | `npm test` |
| S9 (`package.json`, `README.md`, `README.id.md`, `NOTICE.md`) | 4, 6, 7 | Zero-deps check + README link check + `npm run validate` |
| S10 (`npm run validate` 0 errors/0 warnings + `npm test` pass) | 1–7 | `npm run validate` && `npm test` |

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| PowerShell 5.1 argument quoting/forwarding quirks on Windows | Med | Test `install.ps1` directly with Windows PowerShell 5.1 (`Parser::ParseFile` + `-All -DryRun`) |
| Corrupting a user's existing `mcp_config.json` | High | Tier 2a review + atomic temp-file write (`wx` + `rename`) + strict conflict and corrupt-JSON refusal |
| Upstream installer CLI changes (`rtk`, `context-mode`, `agy-fast`) | Med | Best-effort execution with clear manual fallback commands printed in summary; never block 24-skill core install |
| `context-engineering/SKILL.md` exceeding 500-line limit | Low | Enforced in `02-constraints.md` line-count check (currently 353 lines; keep addition ≤ 45 lines) |

## Open Questions

- None.
