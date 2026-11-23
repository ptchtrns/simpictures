#!/usr/bin/env bash
# Runs once when the container is created.
set -euo pipefail
cd "$(dirname "$0")/.."

# pnpm switches itself to the version pinned in package.json
command -v pnpm > /dev/null || npm install -g pnpm
pnpm install
pnpm env:init
