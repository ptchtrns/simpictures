#!/usr/bin/env bash
# Runs once when the container is created.
set -euo pipefail
cd "$(dirname "$0")/.."

sudo corepack enable
pnpm install
pnpm env:init
