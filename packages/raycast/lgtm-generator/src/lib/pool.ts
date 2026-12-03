import { mkdir, readdir, rename, rm, rmdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { txtOf } from './gif.ts';

const pad = (n: number) => String(n).padStart(2, '0');

export const stamp = (d = new Date()): string => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;

const gifs = async (dir: string): Promise<string[]> => (await readdir(dir).catch(() => [])).filter((name) => name.endsWith('.gif')).sort();

export const countPool = async (poolDir: string): Promise<number> => (await gifs(poolDir)).length;

// 同時に起動した別の実行と同じ GIF を取り合ったら、rename に負けたほうは次に古いものを取りにいく
export const takeOldest = async (poolDir: string, dest: string): Promise<boolean> => {
  for (const name of await gifs(poolDir)) {
    const taken = await rename(join(poolDir, name), dest).then(
      () => true,
      () => false,
    );
    if (!taken) continue;
    await rename(join(poolDir, txtOf(name)), txtOf(dest)).catch(() => {});
    return true;
  }
  return false;
};

export const pruneCopied = async (copiedDir: string, keep: number): Promise<void> => {
  const old = (await gifs(copiedDir))
    .filter((name) => name.startsWith('lgtm-'))
    .reverse()
    .slice(keep);
  await Promise.all(old.flatMap((name) => [join(copiedDir, name), join(copiedDir, txtOf(name))].map((p) => rm(p, { force: true }))));
};

export const clearStale = async (dir: string, minutes: number): Promise<void> => {
  const info = await stat(dir).catch(() => undefined);
  if (info && Date.now() - info.mtimeMs > minutes * 60_000) await rmdir(dir).catch(() => {});
};

export const claim = async (dir: string): Promise<boolean> =>
  mkdir(dir).then(
    () => true,
    () => false,
  );

type ReplenishOptions = {
  poolDir: string;
  lockDir: string;
  poolSize: number;
  makeOne: (dest: string) => Promise<boolean>;
  onFailure: () => Promise<void>;
};

export const replenish = async ({ poolDir, lockDir, poolSize, makeOne, onFailure }: ReplenishOptions): Promise<void> => {
  if (!(await claim(lockDir))) return;
  try {
    for (let need = poolSize - (await countPool(poolDir)); need > 0; need = poolSize - (await countPool(poolDir))) {
      const results = await Promise.all(Array.from({ length: need }, (_, i) => makeOne(join(poolDir, `${stamp()}-${i + 1}-${Math.floor(Math.random() * 100_000)}.gif`)).catch(() => false)));
      if (results.includes(false)) {
        await onFailure();
        return;
      }
    }
  } finally {
    await rmdir(lockDir).catch(() => {});
  }
};
