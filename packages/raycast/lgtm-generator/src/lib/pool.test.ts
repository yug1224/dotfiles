import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { claim, clearStale, countPool, pruneCopied, replenish, stamp, takeOldest } from './pool.ts';

const root = await mkdtemp(join(tmpdir(), 'lgtm-pool-'));
after(() => rm(root, { recursive: true, force: true }));

const dirs = async () => {
  const base = await mkdtemp(join(root, 'case-'));
  const poolDir = join(base, 'pool');
  await mkdir(poolDir);
  return { base, poolDir, lockDir: join(base, 'lock') };
};

void test('stamp は既存のストックと名前順で並ぶよう YYYYMMDD-HHMMSS で返す', () => {
  assert.equal(stamp(new Date(2026, 0, 2, 3, 4, 5)), '20260102-030405');
});

void test('replenish は足りない分を同時に作って埋め、失敗を知らせずにロックを外す', async () => {
  const { poolDir, lockDir } = await dirs();
  await writeFile(join(poolDir, 'existing.gif'), 'x');
  let running = 0;
  let maxRunning = 0;
  let failures = 0;
  await replenish({
    poolDir,
    lockDir,
    poolSize: 3,
    makeOne: async (dest) => {
      running++;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((resolve) => setTimeout(resolve, 20));
      await writeFile(dest, 'x');
      running--;
      return true;
    },
    onFailure: async () => {
      failures++;
    },
  });
  assert.equal(await countPool(poolDir), 3);
  assert.equal(maxRunning, 2);
  assert.equal(failures, 0);
  assert.equal(await claim(lockDir), true);
});

void test('replenish は 1 本でも失敗したら失敗を知らせて止まり、ロックを外す', async () => {
  const { poolDir, lockDir } = await dirs();
  let failures = 0;
  let calls = 0;
  await replenish({
    poolDir,
    lockDir,
    poolSize: 2,
    makeOne: async (dest) => {
      calls++;
      if (calls === 1) throw new Error('boom');
      await writeFile(dest, 'x');
      return true;
    },
    onFailure: async () => {
      failures++;
    },
  });
  assert.equal(calls, 2);
  assert.equal(failures, 1);
  assert.equal(await countPool(poolDir), 1);
  assert.equal(await claim(lockDir), true);
});

void test('replenish はロックを取れなければ何もしない', async () => {
  const { poolDir, lockDir } = await dirs();
  await mkdir(lockDir);
  let calls = 0;
  await replenish({
    poolDir,
    lockDir,
    poolSize: 3,
    makeOne: async () => {
      calls++;
      return true;
    },
    onFailure: async () => {},
  });
  assert.equal(calls, 0);
});

void test('takeOldest を同時に呼んでも、ストックがあるかぎりそれぞれ別の GIF を取る', async () => {
  const { base, poolDir } = await dirs();
  await writeFile(join(poolDir, '20260101-000001-1-1.gif'), 'a');
  await writeFile(join(poolDir, '20260101-000002-1-1.gif'), 'b');
  const results = await Promise.all([takeOldest(poolDir, join(base, 'lgtm-a.gif')), takeOldest(poolDir, join(base, 'lgtm-b.gif'))]);
  assert.deepEqual(results, [true, true]);
  assert.deepEqual(await readdir(poolDir), []);
});

void test('takeOldest は一番古い GIF と .txt を移し、空なら false を返す', async () => {
  const { base, poolDir } = await dirs();
  await writeFile(join(poolDir, '20260101-000001-1-1.gif'), 'old');
  await writeFile(join(poolDir, '20260101-000001-1-1.txt'), 'old prompt');
  await writeFile(join(poolDir, '20260101-000002-1-1.gif'), 'new');
  const dest = join(base, 'lgtm-x.gif');
  assert.equal(await takeOldest(poolDir, dest), true);
  assert.deepEqual((await readdir(base)).filter((n) => n.startsWith('lgtm-')).sort(), ['lgtm-x.gif', 'lgtm-x.txt']);
  assert.deepEqual(await readdir(poolDir), ['20260101-000002-1-1.gif']);
  assert.equal(await takeOldest(poolDir, dest), true);
  assert.equal(await takeOldest(poolDir, dest), false);
});

void test('pruneCopied は新しい keep 本だけ残し、対応する .txt も消す', async () => {
  const { base } = await dirs();
  for (let i = 1; i <= 4; i++) {
    await writeFile(join(base, `lgtm-2026010${i}-000000.gif`), 'x');
    await writeFile(join(base, `lgtm-2026010${i}-000000.txt`), 'x');
  }
  await pruneCopied(base, 2);
  assert.deepEqual((await readdir(base)).filter((n) => n.startsWith('lgtm-')).sort(), ['lgtm-20260103-000000.gif', 'lgtm-20260103-000000.txt', 'lgtm-20260104-000000.gif', 'lgtm-20260104-000000.txt']);
});

void test('clearStale は古い印だけ消し、claim は同時に呼んでも 1 つだけ成功する', async () => {
  const { base } = await dirs();
  const fresh = join(base, 'fresh');
  const old = join(base, 'old');
  await mkdir(fresh);
  await mkdir(old);
  await utimes(old, 0, 0);
  await clearStale(fresh, 1);
  await clearStale(old, 1);
  assert.deepEqual(
    (await readdir(base)).filter((n) => n === 'fresh' || n === 'old'),
    ['fresh'],
  );

  const results = await Promise.all(Array.from({ length: 4 }, () => claim(join(base, 'notice'))));
  assert.equal(results.filter(Boolean).length, 1);
});
