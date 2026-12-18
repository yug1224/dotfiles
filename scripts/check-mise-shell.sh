#!/usr/bin/env bash
# mise.toml の [tasks.*] の run（bash）を取り出し、shellcheck にかける。
set -euo pipefail
cd "$(dirname "$0")/.."
dir="$(mktemp -d)"
trap 'rm -r "$dir"' EXIT
python3 - "$dir" <<'PY'
import pathlib, sys, tomllib
for name, task in tomllib.loads(pathlib.Path("mise.toml").read_text())["tasks"].items():
    if isinstance(task.get("run"), str):
        pathlib.Path(sys.argv[1], name.replace(":", "-") + ".sh").write_text(task["run"])
PY
shellcheck -s bash -S warning "$dir"/*.sh
