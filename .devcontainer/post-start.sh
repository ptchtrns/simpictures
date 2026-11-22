#!/usr/bin/env bash
# MiniStack starts alongside the workspace, Compose cannot order them because
# it shares the workspace's network. Wait for it, then recreate any resources
# it lost (a no-op when its state survived).
set -euo pipefail
cd "$(dirname "$0")/.."

# Docker Desktop mounts the host ssh-agent socket as root-only. Not fatal, the
# MiniStack bootstrap below matters more than the agent.
if [ -S "${SSH_AUTH_SOCK:-}" ]; then
  sudo chown "$(id -u):$(id -g)" "$SSH_AUTH_SOCK" || true
fi

for _ in $(seq 60); do
  curl -sf http://localhost:4566/_ministack/health > /dev/null && break
  sleep 1
done

pnpm ministack:bootstrap
