#!/usr/bin/env node
/**
 * validate-links.js
 *
 * Every relative markdown link inside a skill must (1) point at a file that
 * exists and (2) stay inside that skill's own directory.
 *
 * Rule (2) is what keeps per-skill installs working: `npx skills add <repo>
 * --skill <name>` copies only skills/<name>/, so a link that climbs out of it
 * (../../references/x.md) resolves to nothing on the user's machine.
 *
 * Exit codes: 0 = all clear, 1 = one or more broken or escaping links
 */

'use strict';

const fs   = require('fs');
const path = require('path');

const SKILLS_DIR = path.resolve(__dirname, '..', 'skills');
const LINK = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function stripFences(text) {
  return text.replace(/^(`{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, '');
}

// A backticked path such as `references/foo.md` or `scripts/run.js` is a reference too.
const PATH_MENTION = /`((?:\.\.\/)*(?:references|scripts)\/[A-Za-z0-9_.\/-]+\.[A-Za-z0-9]+)`/g;

function main() {
  let errors = 0;
  let checked = 0;
  const sharedCopies = new Map(); // basename -> [{file, content}] for files under references/

  for (const skill of fs.readdirSync(SKILLS_DIR)) {
    const skillDir = path.join(SKILLS_DIR, skill);
    if (!fs.statSync(skillDir).isDirectory()) continue;

    for (const file of walk(skillDir)) {
      const rel = path.relative(process.cwd(), file);
      const raw_text = fs.readFileSync(file, 'utf8');

      if (path.basename(path.dirname(file)) === 'references') {
        const name = path.basename(file);
        if (!sharedCopies.has(name)) sharedCopies.set(name, []);
        sharedCopies.get(name).push({ rel, content: raw_text });
      }

      const text = stripFences(raw_text);
      const refs = [
        ...[...text.matchAll(LINK)].map((m) => m[1]),
        ...[...text.matchAll(PATH_MENTION)].map((m) => m[1]),
      ];

      for (const raw of refs) {
        if (/^(https?:|mailto:|#)/.test(raw)) continue;

        const target = path.resolve(path.dirname(file), raw.split('#')[0]);
        checked++;

        if (target !== skillDir && !target.startsWith(skillDir + path.sep)) {
          console.log(`  ✗ ${rel}: link "${raw}" leaves the skill directory (breaks per-skill installs)`);
          errors++;
        } else if (!fs.existsSync(target)) {
          console.log(`  ✗ ${rel}: link "${raw}" does not exist`);
          errors++;
        }
      }
    }
  }

  // The same reference file may be copied into several skills so each stays
  // self-contained. Copies must never drift apart.
  for (const [name, copies] of sharedCopies) {
    if (copies.length > 1 && copies.some((c) => c.content !== copies[0].content)) {
      console.log(`  ✗ ${name}: copies differ between ${copies.map((c) => c.rel).join(', ')} — keep them identical`);
      errors++;
    }
  }

  console.log(`\n${checked} reference(s) checked — ${errors} problem(s) — ${errors ? 'FAILED' : 'PASSED'}`);
  if (errors > 0) process.exit(1);
}

try {
  main();
} catch (err) {
  console.error(`\nERROR: validate-links failed unexpectedly: ${err.message}`);
  process.exit(1);
}
