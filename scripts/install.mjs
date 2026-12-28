#!/usr/bin/env node
/**
 * Cross-OS all-in installer for agentic-coding-skills.
 *
 * Installs all 24 core skills (always) and optionally configures the token-saver stack
 * (`show-my-code` runtime, `rtk`, `context-mode` including Antigravity MCP config, and
 * `agy-fast` for Antigravity) in best-effort mode without bundling upstream source code.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  configureAntigravityContextMode,
  defaultContextModeModulesDir,
  defaultContextModePrefix,
} from './lib/antigravity-mcp.mjs';
import {
  USAGE_TEXT,
  buildInstallPlan,
  copySkillsToDirectory,
  formatSummaryTable,
  parseArgs,
} from './lib/installer.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_SKILLS_DIR = path.join(REPO_ROOT, 'skills');

function commandExists(cmd) {
  const probe = process.platform === 'win32' ? 'where' : 'which';
  const res = spawnSync(probe, [cmd], { stdio: 'ignore', windowsHide: true });
  return res.status === 0;
}

function runCommand(cmd, args, { cwd, timeout = 180_000 } = {}) {
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    timeout,
    windowsHide: true,
    shell: process.platform === 'win32' && /\.(cmd|bat)$/i.test(cmd),
  });
  return {
    ok: res.status === 0 && !res.error,
    status: res.status,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
    error: res.error ? res.error.message : null,
  };
}

function installShowMyCodeRuntime(destinations) {
  const firstDest = destinations[0]?.targetDir;
  if (!firstDest) {
    return { component: 'show-my-code', status: 'skipped', detail: 'no skill destination resolved' };
  }
  const scriptPath = path.join(firstDest, 'show-my-code', 'install.sh');
  if (!fs.existsSync(scriptPath)) {
    return { component: 'show-my-code', status: 'skipped', detail: `install.sh not found at ${scriptPath}` };
  }
  if (!commandExists('bash')) {
    const hint = process.platform === 'win32'
      ? `bash not found — run inside WSL: bash "${scriptPath}" --here`
      : `bash not found — install bash and run: bash "${scriptPath}" --here`;
    return { component: 'show-my-code', status: 'skipped', detail: hint };
  }
  const r = runCommand('bash', [scriptPath, '--here'], { timeout: 300_000 });
  if (r.ok) {
    return { component: 'show-my-code', status: 'installed', detail: `runtime ready in ${path.dirname(scriptPath)}` };
  }
  return {
    component: 'show-my-code',
    status: 'failed',
    detail: `setup failed — run manually: bash "${scriptPath}" --here`,
  };
}

function installRtk(agents) {
  let installedNow = false;
  if (!commandExists('rtk')) {
    if (process.platform === 'win32' && commandExists('winget')) {
      const r = runCommand('winget', ['install', '--id', 'rtk-ai.rtk', '--accept-source-agreements', '--accept-package-agreements']);
      if (!r.ok) {
        return { component: 'rtk', status: 'skipped', detail: 'winget install failed — run manually: winget install rtk-ai.rtk && rtk init -g' };
      }
      installedNow = true;
    } else if (process.platform !== 'win32' && commandExists('brew')) {
      const r = runCommand('brew', ['install', 'rtk-ai/tap/rtk']);
      if (!r.ok) {
        return { component: 'rtk', status: 'skipped', detail: 'brew install failed — run manually: brew install rtk-ai/tap/rtk && rtk init -g' };
      }
      installedNow = true;
    } else {
      const hint = process.platform === 'win32'
        ? 'rtk/winget not found — install via: winget install rtk-ai.rtk'
        : 'rtk/brew not found — install via: curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/master/install.sh | sh';
      return { component: 'rtk', status: 'skipped', detail: hint };
    }
  }

  if (!commandExists('rtk')) {
    return {
      component: 'rtk',
      status: installedNow ? 'installed' : 'skipped',
      detail: 'installed (restart terminal to refresh PATH, then run: rtk init -g)',
    };
  }

  const hookFlags = {
    claude: ['init', '-g', '--agent', 'claude'],
    cursor: ['init', '-g', '--agent', 'cursor'],
    codex: ['init', '-g', '--codex'],
    gemini: ['init', '-g', '--gemini'],
  };
  const configured = [];
  for (const agent of agents) {
    if (!hookFlags[agent]) continue;
    const r = runCommand('rtk', hookFlags[agent]);
    if (r.ok) configured.push(agent);
  }
  const detail = configured.length
    ? `hooks configured for: ${configured.join(', ')}`
    : 'rtk CLI present (run `rtk init -g` to configure agent hooks)';
  return { component: 'rtk', status: installedNow ? 'installed' : 'already configured', detail };
}

async function installContextMode(options) {
  const notes = [];
  let anyInstalled = false;
  let anyConfigured = false;
  let anyFailed = false;

  if (options.agents.includes('antigravity')) {
    const prefix = defaultContextModePrefix();
    const modulesDir = options.contextModeModules || defaultContextModeModulesDir();
    const serverPath = path.join(modulesDir, 'context-mode', 'server.mjs');

    if (!fs.existsSync(serverPath)) {
      const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
      if (!commandExists(npmCmd)) {
        notes.push('antigravity: npm missing — run `npm install --prefix <prefix> context-mode`');
      } else {
        fs.mkdirSync(prefix, { recursive: true });
        const r = runCommand(npmCmd, ['install', '--prefix', prefix, '--no-audit', '--no-fund', 'context-mode']);
        if (!r.ok) {
          anyFailed = true;
          notes.push(`antigravity: npm install failed (run: npm install --prefix "${prefix}" context-mode)`);
        } else {
          anyInstalled = true;
        }
      }
    }

    if (fs.existsSync(serverPath)) {
      try {
        const res = await configureAntigravityContextMode({
          workspace: options.workspace,
          modulesDir,
          scope: options.scope,
        });
        if (res.status === 'installed') anyInstalled = true;
        else anyConfigured = true;
        notes.push(`antigravity: ${res.status} (${res.serverName})`);
      } catch (err) {
        anyFailed = true;
        notes.push(`antigravity: ${err.message}`);
      }
    }
  }

  if (options.agents.includes('claude')) {
    if (commandExists('claude')) {
      const r = runCommand('claude', ['mcp', 'add', 'context-mode', '--', 'npx', '-y', 'context-mode']);
      if (r.ok) {
        anyInstalled = true;
        notes.push('claude: MCP registered');
      } else {
        notes.push('claude: run `/plugin marketplace add mksglu/context-mode` & `/plugin install context-mode@context-mode`');
      }
    } else {
      notes.push('claude: CLI not found (in Claude Code run `/plugin install context-mode@context-mode`)');
    }
  }

  if (options.agents.includes('codex')) {
    if (commandExists('codex')) {
      runCommand('codex', ['plugin', 'marketplace', 'add', 'mksglu/context-mode']);
      const r = runCommand('codex', ['plugin', 'add', 'context-mode@context-mode']);
      if (r.ok) {
        anyInstalled = true;
        notes.push('codex: plugin added');
      } else {
        notes.push('codex: run `codex plugin marketplace add mksglu/context-mode && codex plugin add context-mode@context-mode`');
      }
    } else {
      notes.push('codex: CLI not found');
    }
  }

  if (options.agents.includes('gemini')) {
    if (commandExists('gemini')) {
      const r = runCommand('gemini', ['extensions', 'install', 'https://github.com/mksglu/context-mode']);
      if (r.ok) {
        anyInstalled = true;
        notes.push('gemini: extension installed');
      } else {
        notes.push('gemini: run `gemini extensions install https://github.com/mksglu/context-mode`');
      }
    } else {
      notes.push('gemini: CLI not found');
    }
  }

  if (options.agents.includes('cursor') || options.agents.includes('shared')) {
    notes.push('cursor/shared: add MCP command `npx -y context-mode`');
  }

  const status = anyFailed
    ? 'failed'
    : anyInstalled
      ? 'installed'
      : anyConfigured
        ? 'already configured'
        : 'skipped';
  return { component: 'context-mode', status, detail: notes.join('; ') };
}

function installAgyFast() {
  const pluginDir = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'agy-fast');
  if (fs.existsSync(pluginDir)) {
    return { component: 'agy-fast', status: 'already configured', detail: pluginDir };
  }
  if (!commandExists('git')) {
    const hint = process.platform === 'win32'
      ? 'git not found — run: irm https://raw.githubusercontent.com/INK-Q/agy-fast/main/install.ps1 | iex'
      : 'git not found — run: curl -fsSL https://raw.githubusercontent.com/INK-Q/agy-fast/main/install.sh | sh';
    return { component: 'agy-fast', status: 'skipped', detail: hint };
  }
  fs.mkdirSync(path.dirname(pluginDir), { recursive: true });
  const r = runCommand('git', ['clone', '--depth', '1', 'https://github.com/INK-Q/agy-fast.git', pluginDir]);
  if (r.ok) {
    return { component: 'agy-fast', status: 'installed', detail: pluginDir };
  }
  return {
    component: 'agy-fast',
    status: 'failed',
    detail: `git clone failed — run manually: git clone https://github.com/INK-Q/agy-fast.git "${pluginDir}"`,
  };
}

async function main() {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 18) {
    console.error(`Error: Node.js 18+ is required (found ${process.version}).`);
    process.exit(1);
  }

  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\n`);
    console.error(USAGE_TEXT);
    process.exit(1);
  }

  if (options.help) {
    console.log(USAGE_TEXT);
    process.exit(0);
  }

  const plan = buildInstallPlan({ options, repoRoot: REPO_ROOT });

  if (options.dryRun) {
    console.log('=== DRY RUN (no files written, no external commands executed) ===\n');
    const preview = plan.steps.map((step) => ({
      component: step.component,
      status: step.enabled ? 'would install' : 'skipped',
      detail: step.enabled ? step.action : step.reason,
    }));
    console.log(formatSummaryTable(preview));
    process.exit(0);
  }

  const results = [];

  // 1. Core 24 skills (required deliverable)
  try {
    const copiedSummaries = [];
    for (const dest of plan.destinations) {
      const res = await copySkillsToDirectory({
        sourceSkillsDir: SOURCE_SKILLS_DIR,
        targetDir: dest.targetDir,
      });
      copiedSummaries.push(`${res.count} skills → ${res.targetDir}`);
    }
    results.push({ component: 'core-skills', status: 'installed', detail: copiedSummaries.join('; ') });
  } catch (err) {
    console.error(`Error installing core skills: ${err.message}`);
    process.exit(1);
  }

  // 2. Optional stack (best-effort; never fails core skill install)
  for (const step of plan.steps.slice(1)) {
    if (!step.enabled) {
      results.push({ component: step.component, status: 'skipped', detail: step.reason });
      continue;
    }
    if (step.component === 'show-my-code') {
      results.push(installShowMyCodeRuntime(plan.destinations));
    } else if (step.component === 'rtk') {
      results.push(installRtk(options.agents));
    } else if (step.component === 'context-mode') {
      results.push(await installContextMode(options));
    } else if (step.component === 'agy-fast') {
      results.push(installAgyFast());
    }
  }

  console.log('\n=== Installation Summary ===\n');
  console.log(formatSummaryTable(results));
  console.log('\nRestart or open a new agent session so newly installed skills and MCP configs are loaded.');
}

main().catch((err) => {
  console.error(`Fatal installer error: ${err.message}`);
  process.exit(1);
});
