import { randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Resolve the dedicated local prefix where the official `context-mode` npm package
 * is installed for Antigravity (never inside the user's project repo).
 */
export function defaultContextModePrefix({
  platform = process.platform,
  env = process.env,
  homeDir = os.homedir(),
} = {}) {
  const p = platform === 'win32' ? path.win32 : path.posix;
  if (platform === 'win32') {
    const localAppData = env && env.LOCALAPPDATA
      ? env.LOCALAPPDATA
      : p.join(homeDir, 'AppData', 'Local');
    return p.join(localAppData, 'AntigravityContextMode');
  }
  const dataHome = env && env.XDG_DATA_HOME
    ? env.XDG_DATA_HOME
    : p.join(homeDir, '.local', 'share');
  return p.join(dataHome, 'antigravity-context-mode');
}

export function defaultContextModeModulesDir(options = {}) {
  const platform = options.platform ?? process.platform;
  const p = platform === 'win32' ? path.win32 : path.posix;
  return p.join(defaultContextModePrefix(options), 'node_modules');
}

/**
 * Atomically configure `context-mode` in Antigravity's `mcp_config.json`.
 *
 * - `scope: 'global'` writes to `<homeDir>/.gemini/config/mcp_config.json` under `context-mode-<slug>`.
 * - `scope: 'project'` writes to `<workspace>/.agents/mcp_config.json` under `context-mode-project`.
 * - Preserves all unrelated MCP servers.
 * - Refuses to overwrite a conflicting entry or malformed JSON (leaves file untouched).
 */
export async function configureAntigravityContextMode({
  workspace,
  modulesDir,
  scope = 'global',
  homeDir = os.homedir(),
  nodeExecPath = process.execPath,
} = {}) {
  if (!workspace || typeof workspace !== 'string') {
    throw new Error('workspace directory is required.');
  }
  if (scope !== 'global' && scope !== 'project') {
    throw new Error(`Invalid scope "${scope}". Expected "global" or "project".`);
  }

  let cwd;
  try {
    cwd = await realpath(workspace);
  } catch {
    throw new Error(`Workspace directory does not exist: ${workspace}`);
  }
  if (!(await stat(cwd)).isDirectory()) {
    throw new Error(`Workspace must be a directory: ${workspace}`);
  }

  const resolvedModules = modulesDir || defaultContextModeModulesDir({ homeDir });
  const rawServer = path.join(resolvedModules, 'context-mode', 'server.mjs');
  let server;
  try {
    server = await realpath(rawServer);
  } catch {
    throw new Error(`context-mode server not found at ${rawServer}. Install the official context-mode npm package first.`);
  }
  if (!(await stat(server)).isFile()) {
    throw new Error(`context-mode server path is not a file: ${server}`);
  }

  const slug = path
    .basename(cwd)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (scope === 'global' && !slug) {
    throw new Error('Choose a workspace folder name containing letters or digits for global mcp_config.json.');
  }

  const serverName = scope === 'global' ? `context-mode-${slug}` : 'context-mode-project';
  const configDir = scope === 'global'
    ? path.join(homeDir, '.gemini', 'config')
    : path.join(cwd, '.agents');
  const configFile = path.join(configDir, 'mcp_config.json');

  const entry = {
    command: nodeExecPath,
    args: [server, '--agent', 'vscode', '--workspace-folder', cwd],
    cwd,
  };

  let config = {};
  let existingFile = false;
  try {
    const st = await lstat(configFile);
    if (st.isSymbolicLink() || !st.isFile()) {
      throw new Error(`Refusing to modify ${configFile}: target is not a regular file (symlink or directory).`);
    }
    existingFile = true;
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  if (existingFile) {
    const raw = await readFile(configFile, 'utf8');
    try {
      config = JSON.parse(raw.replace(/^\uFEFF/, ''));
    } catch (parseErr) {
      throw new Error(`Invalid JSON in ${configFile}: ${parseErr.message}`);
    }
  }

  if (!isPlainObject(config) || (Object.hasOwn(config, 'mcpServers') && !isPlainObject(config.mcpServers))) {
    throw new Error(`Invalid MCP configuration structure in ${configFile}.`);
  }
  config.mcpServers ??= {};

  if (Object.hasOwn(config.mcpServers, serverName)) {
    const previous = config.mcpServers[serverName];
    const sameServer =
      isPlainObject(previous) &&
      previous.command === entry.command &&
      previous.cwd === entry.cwd &&
      Array.isArray(previous.args) &&
      previous.args[0] === server;

    if (sameServer && JSON.stringify(previous.args) === JSON.stringify(entry.args)) {
      return { status: 'already configured', serverName, configFile, server };
    }
    if (!sameServer || previous.args.length !== 1) {
      throw new Error(
        `A different ${serverName} entry exists in ${configFile}. Review it manually before installing.`,
      );
    }
    config.mcpServers[serverName] = { ...previous, args: entry.args };
  } else {
    config.mcpServers[serverName] = entry;
  }

  await mkdir(configDir, { recursive: true });
  const tempFile = path.join(configDir, `mcp_config.${randomUUID()}.tmp`);
  try {
    await writeFile(tempFile, JSON.stringify(config, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    await rename(tempFile, configFile);
  } finally {
    await rm(tempFile, { force: true });
  }

  return { status: 'installed', serverName, configFile, server };
}
