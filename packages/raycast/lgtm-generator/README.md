# lgtm-generator

Gemini でドパガキ（brainrot）系の LGTM の GIF を作り、クリップボードにコピーする Raycast 拡張。

## Installation

```sh
make mise      # brew:ffmpeg を含む（リポジトリルート）
pnpm install   # リポジトリルートで実行
pnpm run dev   # このディレクトリ、またはルートから pnpm --filter lgtm-generator dev
```

初回に Raycast の設定で Gemini の API キー（Gemini API Key）を入力します。GIF の変換に [ffmpeg](https://ffmpeg.org/) を使います。

## Usage

- **Random LGTM (AI)** — ストックの GIF をすぐコピーし、そのまま 3 本まで補充します。テーマを入れると、そのテーマでその場で作ります（30 秒ほど）
- ストックやコピーした GIF は `~/.cache/lgtm-generator/` に置きます。各 GIF と同じ名前の `.txt` に、動画モデルへ渡したプロンプトが残ります

## Development

- **test**: `pnpm run test`（`node --test`。Node 24 で TypeScript のまま動く）
- **check**: `pnpm run check`（lint:check + type:check + fmt:check + test）

## License

[MIT](https://choosealicense.com/licenses/mit/)
