# Constraints: Token-Saver Stack & All-In Installer

Last reviewed: 2026-12-28 · Project-wide owner: [AGENTS.md](../../../AGENTS.md) (no competing `CONSTRAINTS.md` created)

## Floor (Always Enforced, No Setup Required)

- No unimplemented stubs (`throw new Error("Not implemented")`, `TODO` placeholders in shipped code) or silent empty `catch {}` blocks that swallow errors without a documented reason
- No skipped or deleted tests (`test.skip`, `it.skip`) or stripped assertions
- No secrets, tokens, or local machine paths (e.g. `D:\Downloads\...`, `/Users/<name>`, `C:\Users\<name>`) in repo files (`AGENTS.md` Rule #2)
- No upstream code from `context-mode` (Elastic-2.0), `rtk`, or `agy-fast` copied into this repository
- No `node_modules/` committed or copied by the skill installer
- This file is never weakened to make a failing check pass

## Enforced With Numbers

| Dimension | Rule | Why this number | Checked by | Runs at | Kind |
|---|---|---|---|---|---|
| Skill & link validity | `0` errors, `0` warnings across all 24 skills and relative links | Enforces `AGENTS.md` contract and CI green bar | `npm run validate` | every edit / task end / CI | External (repo validator) |
| Zero runtime npm deps | `0` entries in root `dependencies` and `devDependencies` | `AGENTS.md` Rule #8: bundled scripts must stay dependency-free (Node 18+ only) | `node -e "const p=require('./package.json'); if(p.dependencies||p.devDependencies) process.exit(1)"` | task end / CI | External (manifest check) |
| Unit tests | `100%` pass, `0` skipped, `0` writes to real `$HOME`, `0` network calls | Proves flag parsing, path mapping, skill copy, dry-run, and atomic `mcp_config.json` safety | `npm test` (`node --test scripts/test/*.test.mjs`) | task end / CI | Suite |
| JS syntax | `0` syntax errors across `scripts/install.mjs` and `scripts/lib/*.mjs` | Catches ESM syntax issues immediately without running installers | `node --check scripts/install.mjs && node --check scripts/lib/installer.mjs && node --check scripts/lib/antigravity-mcp.mjs` | every edit / task end | External (Node parser) |
| PowerShell syntax | `0` parse errors in `install.ps1` (Windows PowerShell 5.1+ compatible) | Guarantees `install.ps1` parses cleanly on stock Windows | `powershell -NoProfile -Command "$e=$null; [System.Management.Automation.Language.Parser]::ParseFile('install.ps1',[ref]$null,[ref]$e) | Out-Null; if($e.Count){$e; exit 1}"` | task end | External (PS parser) |
| POSIX shell syntax | `0` syntax errors in `install.sh` | Guarantees `install.sh` parses cleanly on macOS/Linux/WSL | `bash -n install.sh` *(or `sh -n install.sh`)* | task end | External (shell parser) |
| Dry-run safety | Exit code `0`, zero filesystem mutations | Confirms CLI entry point runs end-to-end safely | `node scripts/install.mjs --all --dry-run` | task end | Suite / smoke |
| Skill file length | Every edited `SKILL.md` ≤ `500` lines | `AGENTS.md` Skill format limit keeps progressive disclosure lean | `node -e "const fs=require('fs'); for(const f of ['skills/context-engineering/SKILL.md','skills/define-and-plan/SKILL.md','skills/build-and-verify/SKILL.md','skills/frontend-define-and-plan/SKILL.md','skills/frontend-build-and-verify/SKILL.md']){const n=fs.readFileSync(f,'utf8').split(/\r?\n/).length; if(n>500){console.error(f,n); process.exit(1);}}"` | task end | Project |

## Lifecycle Placement & Time Budget

| Moment | Checks | Budget |
|---|---|---|
| Fast (each edit) | `npm run validate` + `node --check` on touched `.mjs` files | < 5s |
| Task end | Fast + `npm test` + `install.ps1` / `install.sh` syntax checks + `--dry-run` + `SKILL.md` line-count check | < 30s |
| Final verification / CI | All rows in "Enforced With Numbers" + `git diff` floor audit | < 60s |

## Measured, Not Yet Enforced

| Metric | Today | Direction |
|---|---|---|
| `skills/context-engineering/SKILL.md` lines | 353 | must stay ≤ 500 |
| Skill count | 24 | unchanged (no 25th skill) |

## Exceptions

None.
