import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { Clipboard, closeMainWindow, getPreferenceValues, type LaunchProps, popToRoot, showHUD, showToast, Toast } from '@raycast/api';

import { config } from './lib/config.ts';
import { generateText, generateVideo } from './lib/gemini.ts';
import { createGif } from './lib/gif.ts';
import { copiedMessage, leaveNotice, takeNotices } from './lib/notices.ts';
import { clearStale, countPool, pruneCopied, replenish, stamp, takeOldest } from './lib/pool.ts';
import { buildPrompt } from './lib/prompt.ts';

type Preferences = { geminiApiKey: string };
type Arguments = { theme?: string };

const finishWithHud = async (message: string) => {
  await closeMainWindow({ clearRootSearch: true });
  await popToRoot({ clearSearchBar: true });
  await showHUD(message);
};

export default async function main(props: LaunchProps<{ arguments: Arguments }>) {
  try {
    const { geminiApiKey } = getPreferenceValues<Preferences>();
    const theme = props.arguments.theme?.trim() ?? '';

    const makeGif = async (gifTheme: string, dest: string, onFallback: () => Promise<void>) =>
      createGif({
        prompt: await buildPrompt({
          theme: gifTheme,
          cacheDir: config.cacheDir,
          writeText: (instruction) => generateText(geminiApiKey, config.textModel, instruction),
          onFallback,
        }),
        dest,
        workRoot: config.cacheDir,
        generateVideo: (prompt) => generateVideo(geminiApiKey, config.videoModel, prompt),
      });

    const replenishPool = () =>
      replenish({
        poolDir: config.poolDir,
        lockDir: config.lockDir,
        poolSize: config.poolSize,
        makeOne: (dest) => makeGif('', dest, () => leaveNotice(config.cacheDir, 'fallback-used')),
        onFailure: () => leaveNotice(config.cacheDir, 'replenish-failed'),
      });

    const copy = async (path: string) => {
      await Clipboard.copy({ file: path });
      await pruneCopied(config.copiedDir, config.keepCopied);
    };

    await mkdir(config.poolDir, { recursive: true });
    await mkdir(config.copiedDir, { recursive: true });
    await clearStale(config.lockDir, 5);
    const notices = await takeNotices(config.cacheDir);
    const current = join(config.copiedDir, `lgtm-${stamp()}-${randomUUID().slice(0, 8)}.gif`);

    if (!theme && (await takeOldest(config.poolDir, current))) {
      await copy(current);
      await finishWithHud(copiedMessage([`ストック ${await countPool(config.poolDir)}/${config.poolSize}`, '裏で補充中', ...notices]));
      await replenishPool();
      return;
    }

    const toast = await showToast({
      style: Toast.Style.Animated,
      title: theme ? `「${theme}」で生成中…` : 'ストックが空なので生成中…',
      message: '30 秒ほどかかります',
    });
    const replenishing = replenishPool();
    let usedFallback = false;
    const created = await makeGif(theme, current, async () => {
      usedFallback = true;
    });
    if (created) {
      await copy(current);
      const head = theme ? [theme] : [`ストック 0/${config.poolSize}`, '裏で補充中'];
      await finishWithHud(copiedMessage([...head, ...notices, ...(usedFallback ? ['予備ネタを使用'] : [])]));
    } else {
      toast.style = Toast.Style.Failure;
      toast.title = '❌ 生成に失敗しました';
      toast.message = notices.join('・') || undefined;
    }
    await replenishing;
  } catch (e) {
    await showToast({ style: Toast.Style.Failure, title: '❌ 生成に失敗しました', message: e instanceof Error ? e.message : String(e) });
  }
}
