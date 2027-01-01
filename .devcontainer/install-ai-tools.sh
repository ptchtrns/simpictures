#!/usr/bin/env bash
# Installs the caveman and rtk tools for Claude Code into the
# container user's home. Safe to re-run, for example after changing a version.
set -euo pipefail

RTK_VERSION=v1.4.0
CAVEMAN_VERSION=v5.1.0
CLAUDE_CODE_VERSION=2.1.355

export PATH="$HOME/.local/bin:$PATH"
settings="$HOME/.claude/settings.json"

curl -fsSL "https://raw.githubusercontent.com/rtk-ai/rtk/$RTK_VERSION/install.sh" | RTK_VERSION="$RTK_VERSION" sh
rtk init -g --agent claude --auto-patch --no-trust-filters < /dev/null

# Editors bundle their own Claude Code, it is not on PATH here
claude() { npx -y "@anthropic-ai/claude-code@$CLAUDE_CODE_VERSION" "$@"; }
# Adding a known marketplace keeps its old version
claude plugin marketplace remove caveman 2> /dev/null || true
claude plugin marketplace add "JuliusBrussee/caveman@$CAVEMAN_VERSION"
claude plugin install caveman@caveman

# Caveman stays off in Agent SDK sessions (Zed) unless a default mode is set
tmp=$(mktemp)
jq '.env.CAVEMAN_DEFAULT_MODE //= "caveman"' "$settings" > "$tmp"
cat "$tmp" > "$settings"
rm "$tmp"
