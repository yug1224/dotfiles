# Extract Readable Content

開いているページの本文を [Readability](https://github.com/mozilla/readability) で抜き出し、テキストとしてクリップボードにコピーする Chrome 拡張です。

## 使い方

1. 本文をコピーしたいページを開く
2. ツールバーの拡張アイコンをクリックするか、`Shift+Ctrl+C`（Mac は `Shift+Control+C`）を押す

## ビルド

`src/index.js` を rspack で `dist/main.js` にまとめます。`make mise`（`extensions:update`）が実行するので、手で回すときだけ `pnpm --filter extract-readable-content build` を使います。
