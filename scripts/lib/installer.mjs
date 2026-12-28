import fs from 'node:fs';
import { cp, lstat, mkdir, readdir, realpath, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { defaultContextModePrefix } from './antigravity-mcp.mjs';

export const CONCRETE_AGENTS = Object.freeze([
  'antigravity',
  'claude',
  'codex',
  'cursor',
  'gemini',
  'shared',
]);

export const VALID_AGENTS = Object.freeze([...CONCRETE_AGENTS, 'all']);
export const VALID_SCOPES = Object.freeze(['global', 'project']);

export const USAGE_TEXT = `Usage: node scripts/install.mjs [options]

Options:
  --all                         Install all 24 skills + optional stack (codemap, rtk, context-mode, agy-fast)
  --agent <list>                Target agent(s): antigravity, claude, codex, cursor, gemini, shared, all
                                (comma-separated or repeated; default: all)
  --scope <global|project>      Install into user-global or project-local directories (default: global)
  --workspace <path>            Workspace directory for project scope & Antigravity MCP config (default: cwd)
  --context-mode-modules <dir>  Override node_modules path for Antigravity context-mode server.mjs
  --skip-codemap                Skip show-my-code Playwright/Chromium runtime setup
  --skip-rtk                    Skip rtk CLI & hook setup
  --skip-context-mode           Skip context-mode MCP/plugin setup
  --skip-agy-fast               Skip agy-fast plugin setup (Antigravity only)
  --skip-token-stack            Skip all token-saver tools (rtk, context-mode, agy-fast)
  --dry-run                     Print planned actions without writing files or running external commands
  -h, --help                    Show this help message
`;

/**
 * Parse CLI arguments for scripts/install.mjs.
 * Pure function: throws Error on unknown flags or invalid values.
 */
export function parseArgs(argv, { cwd = process.cwd() } = {}) {
  const opts = {
    all: false,
    agents: [],
    scope: 'global',
    workspace: cwd,
    contextModeModules: null,
    skipCodemap: false,
    skipRtk: false,
    skipContextMode: false,
    skipAgyFast: false,
    skipTokenStack: false,
    dryRun: false,
    help: false,
  };

  function takeValue(flag, i) {
    const val = argv[i + 1];
    if (val === undefined || val.startsWith('-')) {
      throw new Error(`Missing value for ${flag}`);
    }
    return val;
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--all') {
      opts.all = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--skip-codemap') {
      opts.skipCodemap = true;
    } else if (arg === '--skip-rtk') {
      opts.skipRtk = true;
    } else if (arg === '--skip-context-mode') {
      opts.skipContextMode = true;
    } else if (arg === '--skip-agy-fast') {
      opts.skipAgyFast = true;
    } else if (arg === '--skip-token-stack') {
      opts.skipTokenStack = true;
    } else if (arg === '--agent' || arg.startsWith('--agent=')) {
      const raw = arg.startsWith('--agent=') ? arg.slice('--agent='.length) : takeValue('--agent', i++);
      if (!raw.trim()) throw new Error('Missing value for --agent');
      const items = raw.split(',').map((s) => s.trim().toLowerCase());
      if (items.some((name) => !name)) {
        throw new Error(`Invalid empty entry in --agent "${raw}". Valid values: ${VALID_AGENTS.join(', ')}`);
      }
      for (const name of items) {
        if (!VALID_AGENTS.includes(name)) {
          throw new Error(`Invalid agent "${name}". Valid values: ${VALID_AGENTS.join(', ')}`);
        }
        opts.agents.push(name);
      }
    } else if (arg === '--scope' || arg.startsWith('--scope=')) {
      const raw = (arg.startsWith('--scope=') ? arg.slice('--scope='.length) : takeValue('--scope', i++)).trim().toLowerCase();
      if (!VALID_SCOPES.includes(raw)) {
        throw new Error(`Invalid scope "${raw}". Valid values: ${VALID_SCOPES.join(', ')}`);
      }
      opts.scope = raw;
    } else if (arg === '--workspace' || arg.startsWith('--workspace=')) {
      const raw = arg.startsWith('--workspace=') ? arg.slice('--workspace='.length) : takeValue('--workspace', i++);
      if (!raw.trim()) throw new Error('Missing value for --workspace');
      opts.workspace = path.resolve(cwd, raw);
    } else if (arg === '--context-mode-modules' || arg.startsWith('--context-mode-modules=')) {
      const raw = arg.startsWith('--context-mode-modules=')
        ? arg.slice('--context-mode-modules='.length)
        : takeValue('--context-mode-modules', i++);
      if (!raw.trim()) throw new Error('Missing value for --context-mode-modules');
      opts.contextModeModules = path.resolve(cwd, raw);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  // Default to all agents when omitted or when 'all' is included
  if (opts.agents.length === 0 || opts.agents.includes('all')) {
    opts.agents = [...CONCRETE_AGENTS];
  } else {
    opts.agents = [...new Set(opts.agents)];
  }

  if (opts.skipTokenStack) {
    opts.skipRtk = true;
    opts.skipContextMode = true;
    opts.skipAgyFast = true;
  }

  return opts;
}

/**
 * Map targeted agents + scope to deduplicated skills destination directories.
 * Returns [{ targetDir, agents: string[] }].
 */
export function resolveSkillDestinations({
  agents,
  scope = 'global',
  homeDir = os.homedir(),
  workspace = process.cwd(),
  platform = process.platform,
} = {}) {
  const p = platform === 'win32' ? path.win32 : path.posix;
  const byDir = new Map();

  for (const agent of agents) {
    let dir;
    if (scope === 'project') {
      dir = agent === 'claude'
        ? p.join(workspace, '.claude', 'skills')
        : p.join(workspace, '.agents', 'skills');
    } else {
      if (agent === 'antigravity') {
        dir = p.join(homeDir, '.gemini', 'config', 'skills');
      } else if (agent === 'claude') {
        dir = p.join(homeDir, '.claude', 'skills');
      } else {
        dir = p.join(homeDir, '.agents', 'skills');
      }
    }

    if (!byDir.has(dir)) byDir.set(dir, []);
    byDir.get(dir).push(agent);
  }

  return [...byDir.entries()].map(([targetDir, list]) => ({ targetDir, agents: list }));
}

/**
 * Build a deterministic, side-effect-free installation plan for --dry-run and execution.
 */
export function buildInstallPlan({
  options,
  repoRoot,
  homeDir = os.homedir(),
  platform = process.platform,
  env = process.env,
} = {}) {
  const destinations = resolveSkillDestinations({
    agents: options.agents,
    scope: options.scope,
    homeDir,
    workspace: options.workspace,
    platform,
  });

  const hasAntigravity = options.agents.includes('antigravity');
  const includeOptional = Boolean(options.all);

  const steps = [
    {
      component: 'core-skills',
      enabled: true,
      action: `Copy skills from ${path.join(repoRoot, 'skills')} to ${destinations.map((d) => d.targetDir).join(', ')}`,
      destinations,
    },
    {
      component: 'show-my-code',
      enabled: includeOptional && !options.skipCodemap,
      reason: options.skipCodemap
        ? 'skipped by --skip-codemap'
        : !includeOptional
          ? 'pass --all to install optional stack'
          : null,
      action: 'Run show-my-code/install.sh --here (Playwright, GSAP, headless Chromium)',
    },
    {
      component: 'rtk',
      enabled: includeOptional && !options.skipRtk,
      reason: options.skipRtk
        ? 'skipped by flag'
        : !includeOptional
          ? 'pass --all to install optional stack'
          : null,
      action: 'Install rtk CLI if missing and run rtk init -g for targeted agents',
    },
    {
      component: 'context-mode',
      enabled: includeOptional && !options.skipContextMode,
      reason: options.skipContextMode
        ? 'skipped by flag'
        : !includeOptional
          ? 'pass --all to install optional stack'
          : null,
      action: hasAntigravity
        ? `Configure context-mode for targeted agents (Antigravity npm prefix: ${defaultContextModePrefix({ platform, env, homeDir })})`
        : 'Configure context-mode for targeted agents',
    },
    {
      component: 'agy-fast',
      enabled: includeOptional && !options.skipAgyFast && hasAntigravity,
      reason: options.skipAgyFast
        ? 'skipped by flag'
        : !hasAntigravity
          ? 'Antigravity not in targeted agents'
          : !includeOptional
            ? 'pass --all to install optional stack'
            : null,
      action: 'Install agy-fast plugin for Antigravity (~/.gemini/config/plugins/agy-fast)',
    },
  ];

  return { destinations, steps };
}

function isRegularFile(filePath) {
  try {
    const st = fs.lstatSync(filePath);
    return !st.isSymbolicLink() && st.isFile();
  } catch {
    return false;
  }
}

function isSameOrNested(a, b) {
  const relAB = path.relative(a, b);
  const relBA = path.relative(b, a);
  return (
    relAB === '' ||
    (!relAB.startsWith('..') && !path.isAbsolute(relAB)) ||
    (!relBA.startsWith('..') && !path.isAbsolute(relBA))
  );
}

/**
 * Copy all valid skill directories (subfolders containing a regular SKILL.md file)
 * from sourceSkillsDir into targetDir:
 * - Refuses if sourceSkillsDir and targetDir are identical or nested
 * - Excludes any `node_modules` directory and symlinks
 * - Preserves unrelated pre-existing directories in targetDir
 * - Refuses if targetDir or an existing skill destination is a symlink or non-directory
 */
export async function copySkillsToDirectory({ sourceSkillsDir, targetDir }) {
  try {
    const st = await lstat(targetDir);
    if (st.isSymbolicLink() || !st.isDirectory()) {
      throw new Error(`Refusing to write skills into non-directory or symlink: ${targetDir}`);
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    await mkdir(targetDir, { recursive: true });
  }

  const realSrc = await realpath(sourceSkillsDir);
  const realDst = await realpath(targetDir);
  if (isSameOrNested(realSrc, realDst)) {
    throw new Error(`Refusing to copy skills into same or overlapping directory: ${targetDir}`);
  }

  const entries = await readdir(sourceSkillsDir, { withFileTypes: true });
  const skillNames = entries
    .filter((e) => e.isDirectory() && isRegularFile(path.join(sourceSkillsDir, e.name, 'SKILL.md')))
    .map((e) => e.name)
    .sort();

  for (const name of skillNames) {
    const src = path.join(sourceSkillsDir, name);
    const dst = path.join(targetDir, name);

    try {
      const dstStat = await lstat(dst);
      if (dstStat.isSymbolicLink() || !dstStat.isDirectory()) {
        throw new Error(`Refusing to overwrite non-directory or symlinked skill path: ${dst}`);
      }
      await rm(dst, { recursive: true, force: true });
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    await cp(src, dst, {
      recursive: true,
      dereference: false,
      filter: (srcPath) => {
        const rel = path.relative(src, srcPath);
        if (!rel) return true;
        const segments = rel.split(path.sep);
        if (segments.includes('node_modules')) return false;
        return !fs.lstatSync(srcPath).isSymbolicLink();
      },
    });
  }

  return { targetDir, copiedSkills: skillNames, count: skillNames.length };
}

/**
 * Render a concise summary table of component results.
 */
export function formatSummaryTable(results) {
  const headers = ['Component', 'Status', 'Detail'];
  const rows = results.map((r) => [String(r.component), String(r.status), String(r.detail || '')]);
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cols) => cols.map((c, i) => c.padEnd(widths[i])).join('  |  ');
  const sep = widths.map((w) => '-'.repeat(w)).join('--+--');
  return [line(headers), sep, ...rows.map(line)].join('\n');
}
