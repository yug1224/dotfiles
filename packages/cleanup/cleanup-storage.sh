#!/usr/bin/env bash
# Prune caches and stale Claude Code agent worktrees. Run daily by launchd (com.yug1224.cleanup-storage.plist).
# Usage: ./cleanup-storage.sh            # delete
#        DRY_RUN=1 ./cleanup-storage.sh  # list what would be deleted
set -uo pipefail

export PATH="$HOME/.local/share/mise/shims:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_ENV_HINTS=1

WORKTREE_DAYS="${WORKTREE_DAYS:-7}"
DRY_RUN="${DRY_RUN:-}"

run() {
  echo "+ $*"
  [[ -n "$DRY_RUN" ]] || "$@" || echo "warn: failed: $*" >&2
}

echo "== $(date '+%F %T') free: $(df -h / | awk 'NR==2{print $4}')"

# Volumes hold DB data, so only images unused for a week and build cache.
if docker info >/dev/null 2>&1; then
  run docker image prune -a -f --filter "until=168h"
  run docker builder prune -f --filter "until=168h"
fi

command -v pnpm >/dev/null && run pnpm store prune
command -v brew >/dev/null && run brew cleanup --prune=7
# prune (not clean) keeps entries running MCP servers (serena via uvx) still use; give up instead of waiting on their lock.
command -v uv >/dev/null && UV_LOCK_TIMEOUT=30 run uv cache prune

# Agent worktrees are disposable; skip ones touched recently because a running session may own them.
while IFS= read -r wt; do
  repo="${wt%%/.claude/worktrees/*}"
  run git -C "$repo" worktree remove --force "$wt"
done < <(find "$HOME/Workspaces" -mindepth 5 -maxdepth 5 -type d -path '*/.claude/worktrees/agent-*' -mtime "+$WORKTREE_DAYS" 2>/dev/null)

echo "== done free: $(df -h / | awk 'NR==2{print $4}')"
