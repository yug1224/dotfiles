# `*.local.*` の置き場と初期化

`*.local.*` は個人・自社固有の差分で、Git に載せない（各パッケージの `.gitignore` が `*.local.*` を除外し、`make check-sync` の `check-local-tracked.sh` が追跡漏れを検出する）。dotfiles の作業ツリーに残る `*.local.*` と `mise.local.toml` も Git 外なので、clone し直す前に退避する。

| ファイル                              | 用途                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `packages/claude/settings.local.json` | 端末ごとの env・model・plugins                                                             |
| `packages/zsh/.zshrc.local`           | 端末ごとの環境変数・alias                                                                  |
| `packages/git/config.local`           | 端末ごとの git 設定（`packages/git/config` が `[include]` で読む）                         |
| `packages/mise/config.local.toml`     | 端末ごとの `[tools]` と、`trusted_config_paths` などグローバル専用の settings              |
| `mise.local.toml`                     | 上の 4 つを張る `[dotfiles]` と、端末固有の Skill のリポジトリ（下記「端末固有の Skill」） |

## 張り方

上の 4 つは、dotfiles 直下の `mise.local.toml` の `[dotfiles]` に書き、`make mise`（`mise dotfiles apply`）で張る。`mise.toml` の `[dotfiles]` に書くと、元ファイルが無い端末で apply 全体が `sources do not exist` で止まる。`mise.local.toml` は `mise.toml` と合わせて読み込まれ、`*.local.*` を持つ端末にだけ置くので、この問題が起きない。使うファイルの行だけを書く。

```toml
[dotfiles]
"~/.claude/settings.local.json" = { source = "packages/claude/settings.local.json", mode = "symlink" }
"~/.zshrc.local" = { source = "packages/zsh/.zshrc.local", mode = "symlink" }
"~/.config/git/config.local" = { source = "packages/git/config.local", mode = "symlink" }
"~/.config/mise/config.local.toml" = { source = "packages/mise/config.local.toml", mode = "symlink" }
```

張り先に通常ファイルがあると、apply は上書きせずに止まる。中身を `packages/` 側へ移してから、元のファイルを退避して張り直す。

Grok Build の `permissions.json` にはローカル上書きの仕組みがない。端末差分が要るときは Grok Build の UI 側で設定する。

## 端末固有の Skill

Skill と規約の Git 外の差分は、dotfiles ではなく **GitHub に push しない private リポジトリ** に置く。dotfiles には、そのリポジトリの名前もパスも書かない。Skill と規約の命名・配置と `.local.md` の決まりは yug1224/skills の [CONVENTIONS.md](https://github.com/yug1224/skills/blob/main/CONVENTIONS.md)。

入れるときは、dotfiles 直下の `mise.local.toml` にリポジトリのパスを書く（複数なら `:` 区切り）。`skills:update` が公開側の Skill と一緒に `~/.claude/skills/` と `~/.gemini/config/skills/` に入れる。社内の情報を含みうる本文が Antigravity（Gemini）にも渡る。仕組みは `mise.toml` の `skills:update` のコメントを参照。

```toml
[env]
SKILLS_LOCAL_SOURCES = "<private リポジトリのパス>"
```

`mise.local.toml` が無い端末では公開側の Skill だけが入る。Skill とカーネルが Read する `~/.claude/skills/` のパスが欠けていると、`skills:update` は入れ替えずに失敗する（使うときに作る `overlays/` は確かめない）。反映は `mise -C ~/.dotfiles run skills:update`。

## 置いてはいけない場所

[ai-config-rule.md](../rules/meta/ai-config-rule.md)「禁止」を参照。業務リポジトリ側の Skill の置き場は [project-skills.md](./project-skills.md)。
