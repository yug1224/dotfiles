# Chrome Extensions

個人利用向け Chrome 拡張。ビルドが要る拡張はルートの pnpm workspace（`packages/chrome-extensions/*`）の一員です。

## 拡張一覧

| 名前                     | パス                                                       | 説明                                                     |
| ------------------------ | ---------------------------------------------------------- | -------------------------------------------------------- |
| Extract Readable Content | [`extract-readable-content/`](./extract-readable-content/) | ページ本文を Readability で抜き出してコピーする          |
| Reaction Booster         | [`reaction-booster/`](./reaction-booster/)                 | 対応サイトのいいね・フォロー・スター等をまとめてクリック |
| Remove Tracking Params   | [`remove-tracking-params/`](./remove-tracking-params/)     | 対応サイトの URL からトラッキング用のパラメータを消す    |

## 導入

`make mise`（bootstrap の `extensions:update`）がビルドまで行います。Chrome は今の版でコマンドラインやファイルからの追加を受け付けないので、読み込みだけは端末ごとに初回 1 回、手で行います。

1. Chrome で `chrome://extensions` を開く
2. 右上の「デベロッパーモード」を有効にする
3. 「パッケージ化されていない拡張機能を読み込む」で `~/.dotfiles/packages/chrome-extensions/<名前>/` を選ぶ（`~/.dotfiles` 経由のパスにすると端末をまたいで同じになる）

更新は `make mise`（またはルートで `mise run extensions:update`）のあと、`chrome://extensions` で各拡張の再読み込みボタンを押します。

拡張ごとの詳細は、各サブディレクトリの README を参照してください。
