import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { copiedMessage, leaveNotice, takeNotices } from './notices.ts';

const root = await mkdtemp(join(tmpdir(), 'lgtm-notices-'));
after(() => rm(root, { recursive: true, force: true }));

void test('残した印は次に 1 回だけ取り出され、印のファイルも消える', async () => {
  const cacheDir = await mkdtemp(join(root, 'case-'));
  assert.deepEqual(await takeNotices(cacheDir), []);
  await leaveNotice(cacheDir, 'replenish-failed');
  await leaveNotice(cacheDir, 'fallback-used');
  await leaveNotice(cacheDir, 'fallback-used');
  assert.deepEqual(await takeNotices(cacheDir), ['前回の補充に失敗', '予備ネタを使用']);
  assert.deepEqual(await takeNotices(cacheDir), []);
  assert.deepEqual(await readdir(cacheDir), []);
});

void test('同時に取り出しても、1 つの印は 1 回しか返らない', async () => {
  const cacheDir = await mkdtemp(join(root, 'race-'));
  await leaveNotice(cacheDir, 'replenish-failed');
  const results = await Promise.all([takeNotices(cacheDir), takeNotices(cacheDir)]);
  assert.equal(results.flat().length, 1);
});

void test('コピー完了の HUD は項目を中黒でつなぐ', () => {
  assert.equal(copiedMessage(['ストック 2/3', '裏で補充中', '前回の補充に失敗']), '✅ コピー完了（ストック 2/3・裏で補充中・前回の補充に失敗）');
});
