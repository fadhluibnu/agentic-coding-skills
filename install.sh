#!/usr/bin/env sh
# Cross-OS all-in installer wrapper (macOS / Linux / WSL) for agentic-coding-skills.
# Forwards all arguments to scripts/install.mjs (requires Node.js 18+).
set -eu

if ! command -v node >/dev/null 2>&1; then
  printf 'Error: Node.js 18+ is required to run this installer.\n' >&2
  printf 'Install Node.js from https://nodejs.org/ (or via nvm / Homebrew / apt), then re-run.\n' >&2
  exit 1
fi

if ! node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)"; then
  printf 'Error: Node.js 18+ is required (found %s).\n' "$(node -v)" >&2
  exit 1
fi

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
exec node "$SCRIPT_DIR/scripts/install.mjs" "$@"
