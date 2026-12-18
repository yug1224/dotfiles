#!/usr/bin/env bash
# cleanup-storage.sh が、古い agent worktree のうち消してよいものだけを消す対象にすることを確かめる（DRY_RUN で何も消さない）。
set -euo pipefail
src="$(cd "$(dirname "$0")" && pwd)/cleanup-storage.sh"
home="$(mktemp -d)"
trap 'rm -r "$home"' EXIT
repo="$home/Workspaces/a/repo"
g() { git -c user.name=t -c user.email=t@t "$@"; }
mkdir -p "$repo" && g -C "$repo" init -q && g -C "$repo" commit -q --allow-empty -m base
wt="$repo/.claude/worktrees"
g -C "$repo" worktree add -q -b agent-clean "$wt/agent-clean"
g -C "$repo" worktree add -q -b agent-dirty "$wt/agent-dirty" && touch "$wt/agent-dirty/new.txt"
g -C "$repo" worktree add -q --detach "$wt/agent-detached" && g -C "$wt/agent-detached" commit -q --allow-empty -m lost
g -C "$repo" worktree add -q --detach "$wt/agent-recent"
touch -t 202001010000 "$wt"/agent-{clean,dirty,detached}

out="$(HOME="$home" DRY_RUN=1 "$src" 2>&1)"
fail=0
expect() { grep -qF -- "$1" <<<"$out" || { echo "FAIL: missing: $1" >&2; fail=1; }; }
reject() { ! grep -qF -- "$1" <<<"$out" || { echo "FAIL: unexpected: $1" >&2; fail=1; }; }
expect "worktree remove --force $wt/agent-clean"
expect "skip (uncommitted changes or unreadable): $wt/agent-dirty"
expect "skip (commits only on detached HEAD): $wt/agent-detached"
reject "worktree remove --force $wt/agent-dirty"
reject "worktree remove --force $wt/agent-detached"
reject "$wt/agent-recent"
[[ $fail == 0 ]] || { echo "$out" >&2; exit 1; }
echo "all tests passed"
