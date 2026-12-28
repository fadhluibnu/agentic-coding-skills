# Constraints: Show My Code — Hybrid Activity & Sequence Diagram

Last reviewed: 2026-12-28 · Project-wide owner: [AGENTS.md](../../../AGENTS.md) (no competing `CONSTRAINTS.md` created)

## Floor (Always Enforced, No Setup Required)

- Zero `innerHTML` assignments with codemap/user data in `shared/render.js`, `shared/ui.js`, and `templates/map.html` (DOM APIs + `textContent` only)
- Zero third-party diagram libraries or new root npm dependencies
- Keep `MAX_DEPTH = 8` in `skills/show-my-code/scripts/validate.mjs` intact (do not weaken security/size guards)
- Zero modifications inside `D:/PROJECT/dbaccess`
- No skipped tests, stubs, or local machine paths committed; remove temporary `.preview/` before final verification
- This file is never weakened to make a failing check pass

## Enforced With Numbers

| Dimension | Rule | Why this number | Checked by | Runs at | Kind |
|---|---|---|---|---|---|
| Skill & link validity | `0` errors, `0` warnings across 24 skills & relative links | Enforces `AGENTS.md` contract and CI green bar | `npm run validate` | every edit / task end / CI | External (repo validator) |
| Unit tests | `100%` pass, `0` skipped across `installer.test.mjs` & `show-my-code.test.mjs` | Locks schema validation, secret guard, legacy fallback, and `buildMap` CSP output | `npm test` | task end / CI | Suite |
| JS syntax | `0` parse errors across edited `.mjs` / `.js` files | Immediate catch before browser rendering | `node --check skills/show-my-code/scripts/validate.mjs && node --check skills/show-my-code/shared/render.js && node --check skills/show-my-code/shared/ui.js` | every edit / task end | External (Node parser) |
| DOM safety (no `innerHTML`) | `0` occurrences of `.innerHTML` in `render.js`, `ui.js`, `map.html` | Prevents XSS from untrusted repo strings in self-contained HTML | `node -e "const fs=require('fs'); for(const f of ['skills/show-my-code/shared/render.js','skills/show-my-code/shared/ui.js','skills/show-my-code/templates/map.html']){ if(/\.innerHTML\s*=/.test(fs.readFileSync(f,'utf8'))){ console.error('innerHTML found in',f); process.exit(1);} } console.log('DOM safety OK');"` | task end | Project / security |
| Zero root npm deps | `0` entries in root `dependencies` / `devDependencies` | `AGENTS.md` Rule #8 | `node -e "const p=require('./package.json'); if(p.dependencies||p.devDependencies) process.exit(1); console.log('zero deps OK');"` | task end / CI | External (manifest check) |
| `SKILL.md` line count | Every edited `SKILL.md` ≤ `500` lines | `AGENTS.md` progressive disclosure budget | `node -e "const fs=require('fs'); for(const f of ['skills/show-my-code/SKILL.md','skills/define-and-plan/SKILL.md','skills/build-and-verify/SKILL.md','skills/frontend-define-and-plan/SKILL.md','skills/frontend-build-and-verify/SKILL.md']){const n=fs.readFileSync(f,'utf8').split(/\r?\n/).length; if(n>500){console.error(f,n); process.exit(1);}} console.log('line counts OK');"` | task end | Project |
| Visual review gate | Explicit user visual approval on cloned `flapping-ont` HTML | Verifies diagram readability before final cleanup | Build `.preview/flapping-ont/index.html` with real `build-map.mjs` + user inspection | Checkpoint 2 | Human visual gate |

## Lifecycle Placement & Time Budget

| Moment | Checks | Budget |
|---|---|---|
| Fast (each edit) | `node --check` + `npm run validate` | < 5s |
| Task end | Fast + `npm test` + DOM safety check + `SKILL.md` line counts | < 20s |
| Final verification | All rows above + `.preview/` removed + `git diff` floor audit | < 30s |

## Exceptions

None.
