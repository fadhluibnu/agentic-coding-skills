# Idea Refinement: Token-Saver Stack & All-In Installer

## Confirmed Intent (Stage 1 — Approved 2026-12-28)

- **Outcome:** Menyediakan installer all-in lintas OS (`install.sh` untuk macOS/Linux/WSL dan `install.ps1` untuk Windows PowerShell) beserta helper konfigurasi MCP Antigravity untuk `context-mode` (memasang paket npm resmi `context-mode` + menulis entri `mcp_config.json` dengan `--agent vscode --workspace-folder`), serta panduan *Token-Saver Routing* di dalam skill agar satu perintah instalasi memasang 24 core skills dan stack hemat token (`rtk`, `context-mode`, `agy-fast`, serta runtime `show-my-code`) sesuai agen target.
- **User:** Pengguna publik dan pribadi yang memakai agen coding besar (**Antigravity, Claude Code, Codex, Cursor, Gemini CLI**) di **Windows, macOS, dan Linux**.
- **Why now:** Repo baru saja menggabungkan `show-my-code` (v0.2); proses agentic harian masih boros token, dan `mksglu/context-mode` belum menyediakan installer resmi untuk Antigravity sehingga perlu konfigurasi MCP otomatis yang aman dan portabel.
- **Success:** User bisa menjalankan `install.sh` / `install.ps1` (mendukung `--all`, `--agent`, `--workspace`, `--skip-*`, `--dry-run`) dengan hasil terverifikasi, semua 24 skill terpasang, `context-mode` terkonfigurasi termasuk untuk Antigravity lintas OS, `rtk` + `agy-fast` + runtime `show-my-code` terpasang best-effort dengan ringkasan jelas, `context-engineering` + 4 conductor mengarahkan penggunaan tool hemat token dengan fallback aman, dan `npm run validate` lulus (0 error, 0 warning).
- **Constraint:** Tidak membundel kode upstream `rtk`, `context-mode` (Elastic-2.0), atau `agy-fast` ke repo; tidak hardcode path mesin lokal; tidak otomatis memasang prasyarat OS berat (WSL/Homebrew/Node.js); komponen yang prasyaratnya kurang di-skip dengan instruksi manual tanpa menggagalkan instalasi 24 core skills; seluruh skill tetap *agent-neutral* dan lulus `AGENTS.md`.
- **Out of scope:** Membuat skill baru ke-25, mem-fork atau membundel kode `context-mode` / `rtk` / `agy-fast`, auto-install OS package managers (WSL/Homebrew/Node.js), dan git push otomatis.

---

## Problem Statement

How might we provide a single, cross-OS, multi-agent installation path that deploys all 24 `agentic-coding-skills` plus the token-saving stack (`rtk`, `context-mode` including Antigravity MCP config, `agy-fast`, and optional `show-my-code` runtime) without bundling upstream code, while guiding agents to use those tools automatically when present?

## Recommended Direction

**Unified Node.js Core (`scripts/install.mjs`) + Thin OS Wrappers (`install.sh` & `install.ps1`) + Skill-Level Token-Saver Routing.**

Instead of duplicating complex installer logic across Bash and PowerShell (which drifts quickly on flags, quoting, and JSON editing), all installation logic lives in one dependency-free Node.js 18+ script (`scripts/install.mjs`) with modular pure helpers so it can be verified via `--dry-run` and `node --test`. `install.sh` (macOS/Linux/WSL) and `install.ps1` (Windows PowerShell) act as thin ~20-line entry points that verify `node` exists and forward arguments to `scripts/install.mjs` (also exposed via `npm run install:all`).

For each target agent (`antigravity`, `claude`, `codex`, `cursor`, `gemini`, `shared`, or `all`), the installer copies all 24 skills first (the core deliverable), then runs optional components in best-effort mode with a final summary table (`installed`, `already configured`, `skipped + manual fix`, `failed`):
- **`show-my-code` runtime:** invokes `install.sh --here` inside the installed `show-my-code` folder (or prints the WSL hint on native Windows without bash).
- **`rtk`:** installs the official binary (via `winget` / `brew` / official `install.sh`) if missing and runs `rtk init -g` for the detected/selected agent(s).
- **`context-mode`:** configures per agent — Claude Code (`claude mcp add` / plugin hint), Codex, Gemini CLI (`gemini extensions install`), Cursor, and **Antigravity** (installs official npm `context-mode` into a dedicated local prefix such as `%LOCALAPPDATA%\AntigravityContextMode` on Windows or `~/.local/share/antigravity-context-mode` on POSIX, then atomically patches `~/.gemini/config/mcp_config.json` or `<workspace>/.agents/mcp_config.json` with `--agent vscode --workspace-folder <cwd>`).
- **`agy-fast`:** runs only when `antigravity` is among the target agents; skipped automatically for non-Antigravity targets.

At the skill layer, `context-engineering` gains a concise **Token-Saver Tool Routing** section (detect-and-use priority for `agy-fast`, `context-mode`, and `rtk` with safe fallback to built-in tools), referenced briefly from the four conductors (`define-and-plan`, `build-and-verify`, `frontend-define-and-plan`, `frontend-build-and-verify`) without adding a 25th skill.

## Key Assumptions to Validate

- [ ] Node.js 18+ is available on target machines (already required by `npx skills`, `mutation-runner.js`, and `show-my-code`) — validate with clear preflight check in `install.sh` / `install.ps1`.
- [ ] Official npm package `context-mode` (v2.2.24+) ships `server.mjs` and supports `--agent vscode --workspace-folder <cwd>` across Windows/macOS/Linux — validate path resolution and refuse silently overwriting conflicting `mcp_config.json` entries.
- [ ] Best-effort external installers (`rtk`, `agy-fast`, `context-mode`, `show-my-code`) degrade gracefully when a prerequisite CLI (`winget`, `brew`, `claude`, `codex`, `gemini`, `bash`) is absent — validate via unit tests and `--dry-run` across simulated agent/OS matrices.
- [ ] All skill edits remain 100% agent-neutral and pass `npm run validate` with 0 errors and 0 warnings.

## MVP Scope

**In:**
- `scripts/install.mjs` (plus testable helper module `scripts/lib/installer.mjs` and `scripts/lib/antigravity-mcp.mjs`) — dependency-free Node.js 18+.
- Thin wrappers `install.sh` (POSIX/WSL) and `install.ps1` (Windows PowerShell).
- Flags: `--all`, `--agent <antigravity|claude|codex|cursor|gemini|shared|all>`, `--scope <global|project>`, `--workspace <path>`, `--skip-codemap`, `--skip-rtk`, `--skip-context-mode`, `--skip-agy-fast`, `--skip-token-stack`, `--dry-run`, `--help`.
- Unit tests (`scripts/test/installer.test.mjs`) verifying flag parsing, agent path mapping, atomic `mcp_config.json` patching (create, idempotent re-run, conflict refusal, corrupt JSON refusal), and `--dry-run` plans.
- `skills/context-engineering/SKILL.md` updated with agent-neutral **Token-Saver Tool Routing** + brief pointers in the 4 conductors.
- Updated `package.json`, `README.md`, `README.id.md`, and `NOTICE.md`.

**Out:**
- Bundling source code or binaries of `rtk`, `context-mode`, or `agy-fast`.
- Creating a 25th skill.
- Installing OS prerequisites (WSL, Homebrew, Node.js, ffmpeg).
- Automated git commits/pushes or remote `curl | sh` self-bootstrap outside a clone (a clone + `./install.sh` / `.\install.ps1` is the primary MVP flow; one-liner docs can point to git clone).

## Not Doing (and Why)

- **Bundling upstream `context-mode` / `agy-fast` / `rtk` code** — avoids Elastic-2.0 license mixing, keeps repo lightweight, and ensures users get upstream updates.
- **Writing full duplicated Bash and PowerShell installers** — eliminates 2x maintenance and cross-OS drift; Node 18+ is already a baseline requirement.
- **Auto-installing OS package managers (Homebrew, WSL, Node.js)** — intrusive, requires elevated privileges, and outside an agent-skills repo's responsibility.
- **Adding a 25th standalone skill for token optimization** — `context-engineering` already owns context/token hygiene in this repo's architecture.
- **Overwriting existing conflicting `mcp_config.json` entries silently** — could break a user's custom MCP setup; always refuse and print a clear manual review message.

## Open Questions

- None blocking Stage 3 (`01-spec.md`).
