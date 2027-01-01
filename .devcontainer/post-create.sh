#!/usr/bin/env bash
# Runs once when the container is created.
set -euo pipefail
cd "$(dirname "$0")/.."

# A damaged image layer leaves empty binaries, rebuilding alone reuses it
for bin in ssh git python3; do
  [ -s "/usr/bin/$bin" ] || { echo "/usr/bin/$bin is empty, remove the image and pull it again" >&2; exit 1; }
done

# pnpm switches itself to the version pinned in package.json
command -v pnpm > /dev/null || npm install -g pnpm
pnpm install
pnpm env:init

# Optional tooling, a failed download should not block the container
bash .devcontainer/install-ai-tools.sh || echo "AI tools were not fully installed, re-run .devcontainer/install-ai-tools.sh" >&2
