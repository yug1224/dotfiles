# Playwright MCP

Antigravity からブラウザを操作するための MCP。Claude Code は組み込みブラウザを使うので登録しない。

- 公式: [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)
- CLI: mise で `npm:@playwright/mcp`（[packages/mise/config.toml](../../../mise/config.toml)）
- ブラウザ: `make mise` の bootstrap が `mise run playwright:install`（[mise.toml](../../../../mise.toml)）を呼び、MCP が依存する playwright と同じリビジョンの Chromium・WebKit・Firefox を `~/Library/Caches/ms-playwright/` に入れる。MCP を上げたあとは `make mise` か `mise run playwright:install` を流し直す

## Antigravity に登録する

`~/.gemini/config/mcp_config.json`（`~/.gemini/antigravity/mcp_config.json` はここへの symlink）は、トークンを直書きする MCP があり、Antigravity が UI から書き換えもするので、dotfiles では管理しない（`~/.cursor/mcp.json`・`~/.claude.json` と同じ扱い）。次のエントリを手でマージする。

```json
{
  "mcpServers": {
    "playwright": {
      "command": "/Users/<ユーザー名>/.local/share/mise/shims/playwright-mcp",
      "args": []
    }
  }
}
```

- `command` は mise の shim を絶対パスで書く。Dock から起動した Antigravity には mise の PATH が通らないことがある
- `--isolated` は付けない。既定の永続プロファイルを使い、ログイン状態を次回の起動に残す
- 作業ディレクトリに作られる `.playwright-mcp/` は [packages/git/ignore](../../../git/ignore) で除外済み

## 確かめる

```bash
jq . ~/.gemini/config/mcp_config.json
```

Antigravity を再起動し、MCP の一覧に `playwright` が出ること、エージェントに任意のページを `browser_navigate` で開かせて動くことを確かめる。
