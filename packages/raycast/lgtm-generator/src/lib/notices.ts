import { randomUUID } from 'node:crypto';
import { rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const LABELS = {
  'replenish-failed': '前回の補充に失敗',
  'fallback-used': '予備ネタを使用',
} as const;

export type Notice = keyof typeof LABELS;

const markerOf = (cacheDir: string, notice: Notice) => join(cacheDir, `${notice}.notice`);

export const leaveNotice = async (cacheDir: string, notice: Notice): Promise<void> => {
  await writeFile(markerOf(cacheDir, notice), '');
};

// macOS では同じファイルを同時に unlink すると両方成功するので、rename で 1 つの呼び出しだけが取れるようにしてから消す
const take = async (marker: string): Promise<boolean> => {
  const claimed = `${marker}.${randomUUID()}`;
  if (
    !(await rename(marker, claimed).then(
      () => true,
      () => false,
    ))
  )
    return false;
  await unlink(claimed).catch(() => {});
  return true;
};

export const takeNotices = async (cacheDir: string): Promise<string[]> => {
  const notices = Object.keys(LABELS) as Notice[];
  const taken = await Promise.all(notices.map((notice) => take(markerOf(cacheDir, notice))));
  return notices.filter((_, i) => taken[i]).map((notice) => LABELS[notice]);
};

export const copiedMessage = (parts: readonly string[]): string => `✅ コピー完了（${parts.join('・')}）`;
