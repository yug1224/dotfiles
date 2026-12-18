# `packages/claude/`（~/.claude）

Claude Code のホスト固有設定。`make mise` で `~/.claude/` 配下に symlink を張る。Skill と規約の本文は Grok Build と共有で、`make mise` が yug1224/skills の clone などから `~/.claude/skills/` を作り直す（[shared README](../shared/ai/README.md)）。

```
packages/claude/
├── CLAUDE.md            # 常時カーネル
├── settings.json        # 権限とフック
├── settings.local.json  # 端末ごとの上書き（Git 外。mise.local.toml で張る）
└── hooks/               # 薄いアダプタ。本体は shared/ai/hooks/guard-shell.sh
```

skills の入れ方と自動発火の切り替えは [shared README](../shared/ai/README.md)「各ツールからの見え方」と yug1224/skills の [CONVENTIONS.md](https://github.com/yug1224/skills/blob/main/CONVENTIONS.md)「Skill の自動発火」。

## カーネル

`CLAUDE.md` がカーネルの正本で、`make kernel` が `kernel.mdc` を作る（[ai-config-rule.md](../shared/ai/rules/meta/ai-config-rule.md)「カーネル」）。`codegraph install` が書き足すブロックの扱いは [setup-codegraph.md](../shared/ai/docs/setup-codegraph.md)。

## 権限・フック（settings.json）

- **allow**: `Bash(*)` と `mcp__codegraph__*`。コードを探す MCP は codegraph だけにする（[ai-config-rule.md](../shared/ai/rules/meta/ai-config-rule.md)「禁止」）
- **deny**: `git push` / 破壊的な `gh` / `rm -rf` の前方一致。正は `guard-shell.sh`。`settings.json` 側は保険で、`env git push` などラッパー経由は拾えない
- ガードはサンドボックスではなく事故防止。`gh api -X DELETE` や git alias 経由は対象外
- **PreToolUse**（matcher `Bash`）: `hooks/guard-shell.sh`。deny のときだけ出力し、allow 時は無出力で通常の権限判定に戻す
- **UserPromptSubmit**: `codegraph prompt-hook`（codegraph 未インストール時は何もしない）。毎回 context に入るので、[ai-config-rule.md](../shared/ai/rules/meta/ai-config-rule.md)「常時ロードの例外」に載せている

## プラグイン

全端末で使うプラグインは `settings.json` の `enabledPlugins` と `extraKnownMarketplaces` に書く。marketplace は `source.ref` に commit SHA を書いて固定する。`make mise` の bootstrap が `mise run plugins:update` を呼び、marketplace をその commit で登録し、有効なプラグインを入れる。上げるときは差分を読んでから `source.ref` を書き換え、`mise -C ~/.dotfiles run plugins:update` を実行して Claude Code を再起動する。hook を持たず Skill だけのもの（yomiyasu など）はプラグインにせず、`skills:update` で `gh skill install` する。

## 端末ごとの設定

env・model・plugins など端末ごとの設定は `settings.local.json` に書く。`mise.toml` では張らず、Git 外の `mise.local.toml` の `[dotfiles]` に書いて `make mise` で張る（[setup-local-files.md](../shared/ai/docs/setup-local-files.md)「張り方」）。

セットアップ・運用フローの索引は [shared/ai/docs/README.md](../shared/ai/docs/README.md)。
