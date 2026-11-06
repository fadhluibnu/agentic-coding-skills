#!/usr/bin/env node
/**
 * mutation-runner.js — hand-written mutation testing from a JSON file.
 *
 * You write a list of small mutants ("change `>` to `>=` in this file"); this
 * runs your test command against each one and reports whether the tests noticed.
 * A mutant the tests do NOT notice (a "survivor") is a test that cannot fail for
 * the property it claims to check.
 *
 * Usage:
 *   node mutation-runner.js <mutants.json> [--cwd <dir>] [--max <n>] [--timeout <sec>] [--json]
 *
 * mutants.json:
 *   {
 *     "command": "npx vitest run {tests}",            // {tests} = the mutant's test files
 *     "loadFailurePattern": "optional regex source",  // output that means "suite broke", not "test failed"
 *     "mutants": [
 *       { "id": "m1", "file": "src/price.js", "from": "qty > 0", "to": "qty >= 0",
 *         "tests": ["test/price.test.js"] }
 *     ]
 *   }
 *
 * Safety rules (each one exists because the opposite failed in practice):
 *   - `from` must occur EXACTLY ONCE in the file, otherwise the mutant is "invalid"
 *     (a silently-unapplied mutation would look like a survivor or a kill).
 *   - The unmutated baseline must pass first; a red baseline proves nothing.
 *   - A failing run whose output matches loadFailurePattern (syntax error, missing
 *     module, "no tests found") is "error", NOT a kill: the suite failed to load.
 *   - Files are restored after every mutant (finally), on exit/SIGINT/SIGTERM, and
 *     — if the process is hard-killed — from a journal on the next run.
 *   - After restoring, the file must be byte-identical to the original.
 *
 * Run this against a SANDBOX COPY of the project, never your working tree.
 *
 * Exit codes: 0 = every mutant killed · 1 = at least one survivor
 *             2 = setup problem, invalid/error mutants, or recovered a crashed run
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const DEFAULT_LOAD_FAILURE =
  'no tests? (found|files? found)|failed to (load|import)|cannot find module|SyntaxError|error TS\\d+|Unexpected token|ReferenceError|is not defined';

// ─── args ────────────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const args = { file: null, cwd: process.cwd(), max: 40, timeout: 120, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--cwd') args.cwd = path.resolve(argv[++i]);
    else if (a === '--max') args.max = Number(argv[++i]);
    else if (a === '--timeout') args.timeout = Number(argv[++i]);
    else if (a === '--json') args.json = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (!args.file) args.file = a;
    else fail(`Unexpected argument: ${a}`);
  }
  return args;
}

function fail(msg) {
  console.error(`mutation-runner: ${msg}`);
  process.exit(2);
}

// ─── journal + restore (crash safety) ────────────────────────────────────────

let journalPath = null;
let active = null; // { abs, original: Buffer }

function writeJournal(entry) {
  fs.writeFileSync(journalPath, JSON.stringify({ file: entry.abs, original: entry.original.toString('base64') }));
}

function restoreActive() {
  if (!active) return;
  try {
    fs.writeFileSync(active.abs, active.original);
  } finally {
    active = null;
    try { fs.unlinkSync(journalPath); } catch (_) { /* already gone */ }
  }
}

function recoverFromJournal() {
  if (!fs.existsSync(journalPath)) return;
  const j = JSON.parse(fs.readFileSync(journalPath, 'utf8'));
  fs.writeFileSync(j.file, Buffer.from(j.original, 'base64'));
  fs.unlinkSync(journalPath);
  console.error(`mutation-runner: a previous run was interrupted. Restored ${j.file} from the journal.`);
  console.error('Check `git status`/`git diff` in your sandbox, then run again.');
  process.exit(2);
}

function installSafetyNets() {
  process.on('exit', restoreActive);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { restoreActive(); process.exit(2); });
  process.on('uncaughtException', (e) => { restoreActive(); console.error(e); process.exit(2); });
}

// ─── running ─────────────────────────────────────────────────────────────────

function quote(p) { return /\s/.test(p) ? JSON.stringify(p) : p; }

function runCommand(template, tests, cwd, timeoutSec) {
  const cmd = template.replace('{tests}', tests.map(quote).join(' '));
  const r = spawnSync(cmd, { shell: true, cwd, encoding: 'utf8', timeout: timeoutSec * 1000, maxBuffer: 64 * 1024 * 1024 });
  return {
    status: r.status,
    timedOut: r.error && r.error.code === 'ETIMEDOUT',
    output: `${r.stdout || ''}\n${r.stderr || ''}`,
  };
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let n = 0, i = 0;
  while ((i = haystack.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
  return n;
}

function runMutant(m, cfg, args, loadFailure) {
  const abs = path.resolve(args.cwd, m.file);
  if (!fs.existsSync(abs)) return { status: 'invalid', note: `file not found: ${m.file}` };

  const original = fs.readFileSync(abs);
  const text = original.toString('utf8');
  const occurrences = countOccurrences(text, m.from);
  if (occurrences !== 1) {
    return { status: 'invalid', note: occurrences === 0 ? '`from` not found' : `\`from\` occurs ${occurrences} times (must be exactly 1)` };
  }

  const idx = text.indexOf(m.from);
  const mutated = text.slice(0, idx) + m.to + text.slice(idx + m.from.length);

  active = { abs, original };
  writeJournal(active);
  let result;
  try {
    fs.writeFileSync(abs, Buffer.from(mutated, 'utf8'));
    result = runCommand(cfg.command, m.tests, args.cwd, args.timeout);
  } finally {
    restoreActive();
  }

  if (!fs.readFileSync(abs).equals(original)) {
    console.error(`mutation-runner: FATAL — ${m.file} is not byte-identical after restore. Stop and check it by hand.`);
    process.exit(2);
  }

  if (result.timedOut) return { status: 'killed', note: 'timed out (counts as detected)' };
  if (result.status === 0) return { status: 'survived', note: 'tests still pass — they cannot fail for this change' };
  if (loadFailure.test(result.output)) return { status: 'error', note: 'suite failed to load/run — not a real kill; fix the mutant' };
  return { status: 'killed', note: '' };
}

// ─── main ────────────────────────────────────────────────────────────────────

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.file) {
    console.log('Usage: node mutation-runner.js <mutants.json> [--cwd <dir>] [--max <n>] [--timeout <sec>] [--json]');
    process.exit(args.help ? 0 : 2);
  }

  journalPath = path.join(args.cwd, '.mutation-runner-journal.json');
  recoverFromJournal();

  let cfg;
  try { cfg = JSON.parse(fs.readFileSync(path.resolve(args.file), 'utf8')); }
  catch (e) { fail(`cannot read ${args.file}: ${e.message}`); }

  if (typeof cfg.command !== 'string' || !cfg.command) fail('"command" is required');
  if (!Array.isArray(cfg.mutants) || cfg.mutants.length === 0) fail('"mutants" must be a non-empty array');
  if (cfg.mutants.length > args.max) fail(`${cfg.mutants.length} mutants exceeds --max ${args.max}. Split the slice or raise --max deliberately.`);
  const ids = new Set();
  for (const m of cfg.mutants) {
    for (const k of ['id', 'file', 'from', 'to']) if (typeof m[k] !== 'string' || !m[k]) fail(`mutant is missing "${k}": ${JSON.stringify(m)}`);
    if (!Array.isArray(m.tests) || m.tests.length === 0) fail(`mutant ${m.id} needs a non-empty "tests" array`);
    if (m.from === m.to) fail(`mutant ${m.id}: "from" and "to" are identical`);
    if (ids.has(m.id)) fail(`duplicate mutant id: ${m.id}`);
    ids.add(m.id);
  }

  let loadFailure;
  try { loadFailure = new RegExp(cfg.loadFailurePattern || DEFAULT_LOAD_FAILURE, 'i'); }
  catch (e) { fail(`bad loadFailurePattern: ${e.message}`); }

  installSafetyNets();

  // Baseline: the unmutated suite must be green, or nothing below means anything.
  const allTests = [...new Set(cfg.mutants.flatMap((m) => m.tests))];
  const base = runCommand(cfg.command, allTests, args.cwd, args.timeout);
  if (base.status !== 0) {
    console.error('mutation-runner: the BASELINE (unmutated) run fails. Fix the tests first.\n');
    console.error(base.output.split('\n').slice(-25).join('\n'));
    process.exit(2);
  }

  const results = cfg.mutants.map((m) => ({ id: m.id, file: m.file, from: m.from, to: m.to, ...runMutant(m, cfg, args, loadFailure) }));

  const count = (s) => results.filter((r) => r.status === s).length;
  const summary = { total: results.length, killed: count('killed'), survived: count('survived'), invalid: count('invalid'), error: count('error') };

  if (args.json) {
    console.log(JSON.stringify({ summary, results }, null, 2));
  } else {
    for (const r of results) {
      const icon = { killed: '✓ killed  ', survived: '✗ SURVIVED', invalid: '? invalid ', error: '! error   ' }[r.status];
      console.log(`  ${icon} ${r.id}  ${r.file}  \`${r.from}\` → \`${r.to}\`${r.note ? `  — ${r.note}` : ''}`);
    }
    const score = summary.total ? Math.round((summary.killed / summary.total) * 100) : 0;
    console.log(`\n${summary.total} mutants — ${summary.killed} killed, ${summary.survived} survived, ${summary.invalid} invalid, ${summary.error} error — kill rate ${score}%`);
  }

  if (summary.invalid || summary.error) process.exit(2);
  if (summary.survived) process.exit(1);
}

main();
