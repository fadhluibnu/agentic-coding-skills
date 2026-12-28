import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

import {
  defaultContextModeModulesDir,
  configureAntigravityContextMode,
} from '../lib/antigravity-mcp.mjs';
import {
  parseArgs,
  resolveSkillDestinations,
  buildInstallPlan,
  copySkillsToDirectory,
  formatSummaryTable,
} from '../lib/installer.mjs';

async function withTempDir(fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'acs-installer-test-'));
  try {
    return await fn(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

async function createFakeContextMode(baseDir) {
  const modulesDir = path.join(baseDir, 'fake-modules');
  const pkgDir = path.join(modulesDir, 'context-mode');
  await fs.mkdir(pkgDir, { recursive: true });
  const serverPath = path.join(pkgDir, 'server.mjs');
  await fs.writeFile(serverPath, '// fake context-mode server\n', 'utf8');
  return { modulesDir, serverPath: await fs.realpath(serverPath) };
}

test('defaultContextModeModulesDir resolves platform-specific dedicated prefix', () => {
  const win = defaultContextModeModulesDir({
    platform: 'win32',
    env: { LOCALAPPDATA: 'C:\\Users\\Demo\\AppData\\Local' },
    homeDir: 'C:\\Users\\Demo',
  });
  assert.equal(win, path.win32.join('C:\\Users\\Demo\\AppData\\Local', 'AntigravityContextMode', 'node_modules'));

  const posix = defaultContextModeModulesDir({
    platform: 'linux',
    env: {},
    homeDir: '/home/demo',
  });
  assert.equal(posix, path.posix.join('/home/demo', '.local', 'share', 'antigravity-context-mode', 'node_modules'));
});

test('configureAntigravityContextMode creates global mcp_config.json atomically and is idempotent', async () => {
  await withTempDir(async (tmp) => {
    const fakeHome = path.join(tmp, 'home');
    const workspace = path.join(tmp, 'My App');
    await fs.mkdir(fakeHome, { recursive: true });
    await fs.mkdir(workspace, { recursive: true });
    const { modulesDir, serverPath } = await createFakeContextMode(tmp);

    const first = await configureAntigravityContextMode({
      workspace,
      modulesDir,
      scope: 'global',
      homeDir: fakeHome,
    });

    assert.equal(first.status, 'installed');
    assert.equal(first.serverName, 'context-mode-my-app');
    const expectedFile = path.join(fakeHome, '.gemini', 'config', 'mcp_config.json');
    assert.equal(first.configFile, expectedFile);

    const parsed = JSON.parse(await fs.readFile(expectedFile, 'utf8'));
    const realWorkspace = await fs.realpath(workspace);
    assert.deepEqual(parsed.mcpServers['context-mode-my-app'], {
      command: process.execPath,
      args: [serverPath, '--agent', 'vscode', '--workspace-folder', realWorkspace],
      cwd: realWorkspace,
    });

    const second = await configureAntigravityContextMode({
      workspace,
      modulesDir,
      scope: 'global',
      homeDir: fakeHome,
    });
    assert.equal(second.status, 'already configured');
  });
});

test('configureAntigravityContextMode supports project scope and preserves unrelated servers', async () => {
  await withTempDir(async (tmp) => {
    const workspace = path.join(tmp, 'proj');
    await fs.mkdir(path.join(workspace, '.agents'), { recursive: true });
    const configFile = path.join(workspace, '.agents', 'mcp_config.json');
    await fs.writeFile(
      configFile,
      JSON.stringify({ mcpServers: { other: { command: 'node', args: ['other.js'] } } }, null, 2),
      'utf8',
    );
    const { modulesDir, serverPath } = await createFakeContextMode(tmp);

    const res = await configureAntigravityContextMode({
      workspace,
      modulesDir,
      scope: 'project',
    });

    assert.equal(res.status, 'installed');
    assert.equal(res.serverName, 'context-mode-project');
    const parsed = JSON.parse(await fs.readFile(configFile, 'utf8'));
    assert.deepEqual(parsed.mcpServers.other, { command: 'node', args: ['other.js'] });
    assert.equal(parsed.mcpServers['context-mode-project'].args[0], serverPath);
  });
});

test('configureAntigravityContextMode refuses conflicting entry without mutating file', async () => {
  await withTempDir(async (tmp) => {
    const workspace = path.join(tmp, 'proj');
    await fs.mkdir(path.join(workspace, '.agents'), { recursive: true });
    const configFile = path.join(workspace, '.agents', 'mcp_config.json');
    const original = JSON.stringify({
      mcpServers: {
        'context-mode-project': { command: 'custom-bin', args: ['--custom'] },
      },
    }, null, 2);
    await fs.writeFile(configFile, original, 'utf8');
    const { modulesDir } = await createFakeContextMode(tmp);

    await assert.rejects(
      () => configureAntigravityContextMode({ workspace, modulesDir, scope: 'project' }),
      /different context-mode-project entry exists/i,
    );
    assert.equal(await fs.readFile(configFile, 'utf8'), original);
  });
});

test('configureAntigravityContextMode refuses corrupt JSON without mutating file', async () => {
  await withTempDir(async (tmp) => {
    const workspace = path.join(tmp, 'proj');
    await fs.mkdir(path.join(workspace, '.agents'), { recursive: true });
    const configFile = path.join(workspace, '.agents', 'mcp_config.json');
    const broken = '{ "mcpServers": [not valid json';
    await fs.writeFile(configFile, broken, 'utf8');
    const { modulesDir } = await createFakeContextMode(tmp);

    await assert.rejects(
      () => configureAntigravityContextMode({ workspace, modulesDir, scope: 'project' }),
      /invalid json|mcp_config\.json/i,
    );
    assert.equal(await fs.readFile(configFile, 'utf8'), broken);
  });
});

test('configureAntigravityContextMode refuses non-object JSON root or invalid mcpServers without mutating file', async () => {
  await withTempDir(async (tmp) => {
    const workspace = path.join(tmp, 'proj');
    await fs.mkdir(path.join(workspace, '.agents'), { recursive: true });
    const configFile = path.join(workspace, '.agents', 'mcp_config.json');
    const { modulesDir } = await createFakeContextMode(tmp);

    for (const bad of ['[]', '{"mcpServers":[]}', '{"mcpServers":null}']) {
      await fs.writeFile(configFile, bad, 'utf8');
      await assert.rejects(
        () => configureAntigravityContextMode({ workspace, modulesDir, scope: 'project' }),
        /invalid mcp configuration structure/i,
      );
      assert.equal(await fs.readFile(configFile, 'utf8'), bad);
    }
  });
});

test('configureAntigravityContextMode preserves unrelated top-level keys, leaves no .tmp files, and upgrades legacy 1-arg entry', async () => {
  await withTempDir(async (tmp) => {
    const workspace = path.join(tmp, 'proj');
    const agentsDir = path.join(workspace, '.agents');
    await fs.mkdir(agentsDir, { recursive: true });
    const configFile = path.join(agentsDir, 'mcp_config.json');
    const { modulesDir, serverPath } = await createFakeContextMode(tmp);
    const realWorkspace = await fs.realpath(workspace);

    await fs.writeFile(
      configFile,
      JSON.stringify({
        customFlag: true,
        mcpServers: {
          'context-mode-project': {
            command: process.execPath,
            args: [serverPath],
            cwd: realWorkspace,
          },
        },
      }, null, 2),
      'utf8',
    );

    const res = await configureAntigravityContextMode({ workspace, modulesDir, scope: 'project' });
    assert.equal(res.status, 'installed');

    const parsed = JSON.parse(await fs.readFile(configFile, 'utf8'));
    assert.equal(parsed.customFlag, true);
    assert.deepEqual(parsed.mcpServers['context-mode-project'].args, [
      serverPath,
      '--agent',
      'vscode',
      '--workspace-folder',
      realWorkspace,
    ]);

    const leftover = (await fs.readdir(agentsDir)).filter((f) => f.endsWith('.tmp'));
    assert.deepEqual(leftover, []);
  });
});

test('configureAntigravityContextMode refuses non-regular configFile (directory or symlink) and invalid inputs', async () => {
  await withTempDir(async (tmp) => {
    const workspace = path.join(tmp, 'proj');
    const agentsDir = path.join(workspace, '.agents');
    await fs.mkdir(agentsDir, { recursive: true });
    const configFile = path.join(agentsDir, 'mcp_config.json');
    const { modulesDir } = await createFakeContextMode(tmp);

    // Directory at mcp_config.json path must be refused
    await fs.mkdir(configFile);
    await assert.rejects(
      () => configureAntigravityContextMode({ workspace, modulesDir, scope: 'project' }),
      /not a regular file/i,
    );
    await fs.rm(configFile, { recursive: true, force: true });

    // Symlink at mcp_config.json path must be refused (when OS permits symlink creation)
    const target = path.join(tmp, 'real-mcp.json');
    await fs.writeFile(target, '{"mcpServers":{}}', 'utf8');
    let symlinkCreated = false;
    try {
      await fs.symlink(target, configFile);
      symlinkCreated = true;
    } catch {
      // Unprivileged Windows environments may disallow file symlinks
    }
    if (symlinkCreated) {
      await assert.rejects(
        () => configureAntigravityContextMode({ workspace, modulesDir, scope: 'project' }),
        /not a regular file/i,
      );
      await fs.rm(configFile, { force: true });
    }

    // Invalid scope and missing server.mjs
    await assert.rejects(
      () => configureAntigravityContextMode({ workspace, modulesDir, scope: 'invalid' }),
      /invalid scope/i,
    );
    await assert.rejects(
      () => configureAntigravityContextMode({ workspace, modulesDir: path.join(tmp, 'empty'), scope: 'project' }),
      /context-mode server not found/i,
    );
  });
});

// ─── Task 2: installer.mjs tests ─────────────────────────────────────────────

test('parseArgs handles defaults, comma/repeated agents, skip flags, and rejects invalid inputs', () => {
  const def = parseArgs([], { cwd: '/repo' });
  assert.equal(def.scope, 'global');
  assert.equal(def.dryRun, false);
  assert.equal(def.agents.length, 6);

  const custom = parseArgs(
    ['--all', '--agent', 'antigravity,claude', '--agent=cursor', '--scope', 'project', '--skip-token-stack', '--dry-run'],
    { cwd: '/repo' },
  );
  assert.equal(custom.all, true);
  assert.equal(custom.scope, 'project');
  assert.equal(custom.dryRun, true);
  assert.deepEqual(custom.agents, ['antigravity', 'claude', 'cursor']);
  assert.equal(custom.skipRtk, true);
  assert.equal(custom.skipContextMode, true);
  assert.equal(custom.skipAgyFast, true);

  assert.throws(() => parseArgs(['--unknown-flag']), /unknown option/i);
  assert.throws(() => parseArgs(['--agent', 'nonexistent']), /invalid agent/i);
  assert.throws(() => parseArgs(['--agent=,']), /invalid empty entry/i);
  assert.throws(() => parseArgs(['--agent', ' , ']), /invalid empty entry/i);
  assert.throws(() => parseArgs(['--scope=']), /invalid scope/i);
  assert.throws(() => parseArgs(['--workspace=']), /missing value/i);
  assert.throws(() => parseArgs(['--scope', 'system']), /invalid scope/i);
  assert.throws(() => parseArgs(['--agent']), /missing value/i);
});

test('resolveSkillDestinations maps global and project agent directories and deduplicates shared paths', () => {
  const globalDests = resolveSkillDestinations({
    agents: ['antigravity', 'claude', 'codex', 'cursor', 'gemini', 'shared'],
    scope: 'global',
    homeDir: '/home/u',
    workspace: '/work/app',
    platform: 'linux',
  });
  assert.equal(globalDests.length, 3);
  assert.deepEqual(
    globalDests.map((d) => d.targetDir),
    ['/home/u/.gemini/config/skills', '/home/u/.claude/skills', '/home/u/.agents/skills'],
  );

  const projectDests = resolveSkillDestinations({
    agents: ['antigravity', 'claude', 'codex'],
    scope: 'project',
    homeDir: '/home/u',
    workspace: '/work/app',
    platform: 'linux',
  });
  assert.equal(projectDests.length, 2);
  assert.deepEqual(
    projectDests.map((d) => d.targetDir),
    ['/work/app/.agents/skills', '/work/app/.claude/skills'],
  );
});

test('buildInstallPlan enables agy-fast only when antigravity is targeted', () => {
  const claudeOnly = parseArgs(['--all', '--agent', 'claude', '--dry-run'], { cwd: '/work' });
  const planClaude = buildInstallPlan({ options: claudeOnly, repoRoot: '/repo', homeDir: '/home/u', platform: 'linux', env: {} });
  const agyStepClaude = planClaude.steps.find((s) => s.component === 'agy-fast');
  assert.equal(agyStepClaude.enabled, false);
  assert.match(agyStepClaude.reason, /Antigravity not in targeted agents/i);

  const withAgy = parseArgs(['--all', '--agent', 'antigravity', '--dry-run'], { cwd: '/work' });
  const planAgy = buildInstallPlan({ options: withAgy, repoRoot: '/repo', homeDir: '/home/u', platform: 'linux', env: {} });
  const agyStep = planAgy.steps.find((s) => s.component === 'agy-fast');
  assert.equal(agyStep.enabled, true);

  // Without --all, optional stack steps are disabled
  const coreOnly = parseArgs(['--agent', 'antigravity', '--dry-run'], { cwd: '/work' });
  const planCore = buildInstallPlan({ options: coreOnly, repoRoot: '/repo', homeDir: '/home/u', platform: 'linux', env: {} });
  assert.equal(planCore.steps.find((s) => s.component === 'core-skills').enabled, true);
  assert.equal(planCore.steps.find((s) => s.component === 'show-my-code').enabled, false);
  assert.equal(planCore.steps.find((s) => s.component === 'rtk').enabled, false);
  assert.equal(planCore.steps.find((s) => s.component === 'context-mode').enabled, false);
  assert.equal(planCore.steps.find((s) => s.component === 'agy-fast').enabled, false);
});

test('copySkillsToDirectory copies skills, excludes node_modules, and preserves unrelated skills', async () => {
  await withTempDir(async (tmp) => {
    const src = path.join(tmp, 'src-skills');
    const dst = path.join(tmp, 'dst-skills');

    // Create two skills, one with node_modules that must be excluded
    await fs.mkdir(path.join(src, 'alpha', 'node_modules', 'pkg'), { recursive: true });
    await fs.writeFile(path.join(src, 'alpha', 'SKILL.md'), '---\nname: alpha\n---\n', 'utf8');
    await fs.writeFile(path.join(src, 'alpha', 'node_modules', 'pkg', 'index.js'), 'nope', 'utf8');
    await fs.mkdir(path.join(src, 'beta'), { recursive: true });
    await fs.writeFile(path.join(src, 'beta', 'SKILL.md'), '---\nname: beta\n---\n', 'utf8');
    await fs.mkdir(path.join(src, 'not-a-skill'), { recursive: true });

    // Pre-existing unrelated skill in destination
    await fs.mkdir(path.join(dst, 'user-custom-skill'), { recursive: true });
    await fs.writeFile(path.join(dst, 'user-custom-skill', 'SKILL.md'), 'keep me', 'utf8');

    const res = await copySkillsToDirectory({ sourceSkillsDir: src, targetDir: dst });
    assert.equal(res.count, 2);
    assert.deepEqual(res.copiedSkills, ['alpha', 'beta']);

    assert.equal(await fs.readFile(path.join(dst, 'user-custom-skill', 'SKILL.md'), 'utf8'), 'keep me');
    assert.equal(await fs.readFile(path.join(dst, 'alpha', 'SKILL.md'), 'utf8'), '---\nname: alpha\n---\n');
    await assert.rejects(() => fs.stat(path.join(dst, 'alpha', 'node_modules')));
    await assert.rejects(() => fs.stat(path.join(dst, 'not-a-skill')));

    // Idempotent re-run overwrites skill cleanly while preserving unrelated skill
    const second = await copySkillsToDirectory({ sourceSkillsDir: src, targetDir: dst });
    assert.equal(second.count, 2);
    assert.equal(await fs.readFile(path.join(dst, 'user-custom-skill', 'SKILL.md'), 'utf8'), 'keep me');
  });
});

test('copySkillsToDirectory refuses same/overlapping directory and non-directory destination collision', async () => {
  await withTempDir(async (tmp) => {
    const src = path.join(tmp, 'src-skills');
    const dst = path.join(tmp, 'dst-skills');
    await fs.mkdir(path.join(src, 'alpha'), { recursive: true });
    await fs.writeFile(path.join(src, 'alpha', 'SKILL.md'), '---\nname: alpha\n---\n', 'utf8');

    // Same directory must be refused without deleting source
    await assert.rejects(
      () => copySkillsToDirectory({ sourceSkillsDir: src, targetDir: src }),
      /same or overlapping directory/i,
    );
    assert.equal(await fs.readFile(path.join(src, 'alpha', 'SKILL.md'), 'utf8'), '---\nname: alpha\n---\n');

    // Pre-existing regular file at skill destination must be refused without deletion
    await fs.mkdir(dst, { recursive: true });
    await fs.writeFile(path.join(dst, 'alpha'), 'do not delete me', 'utf8');
    await assert.rejects(
      () => copySkillsToDirectory({ sourceSkillsDir: src, targetDir: dst }),
      /non-directory or symlink/i,
    );
    assert.equal(await fs.readFile(path.join(dst, 'alpha'), 'utf8'), 'do not delete me');
  });
});

test('formatSummaryTable renders aligned status rows', () => {
  const out = formatSummaryTable([
    { component: 'core-skills', status: 'installed', detail: '24 skills' },
    { component: 'agy-fast', status: 'skipped', detail: 'not targeted' },
  ]);
  assert.match(out, /core-skills/);
  assert.match(out, /agy-fast/);
  assert.match(out, /skipped/);
});

// ─── Task 3: install.mjs CLI smoke tests ─────────────────────────────────────

const INSTALL_CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'install.mjs');

test('install.mjs --help exits 0 and prints usage', () => {
  const out = execFileSync(process.execPath, [INSTALL_CLI, '--help'], { encoding: 'utf8' });
  assert.match(out, /Usage: node scripts\/install\.mjs/);
  assert.match(out, /--dry-run/);
});

test('install.mjs --all --dry-run exits 0 and prints summary without writing files', () => {
  const out = execFileSync(process.execPath, [INSTALL_CLI, '--all', '--dry-run'], { encoding: 'utf8' });
  assert.match(out, /DRY RUN/);
  assert.match(out, /core-skills/);
  assert.match(out, /show-my-code/);
  assert.match(out, /rtk/);
  assert.match(out, /context-mode/);
  assert.match(out, /agy-fast/);
});

test('install.mjs exits non-zero on unknown flag', () => {
  assert.throws(
    () => execFileSync(process.execPath, [INSTALL_CLI, '--definitely-invalid'], { encoding: 'utf8', stdio: 'pipe' }),
    (err) => err.status !== 0,
  );
});
