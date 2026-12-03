import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { promisify } from 'node:util';

import { createGif } from './gif.ts';

const run = promisify(execFile);
const root = await mkdtemp(join(tmpdir(), 'lgtm-gif-'));
after(() => rm(root, { recursive: true, force: true }));

const sampleMp4 = async (): Promise<Buffer> => {
  const path = join(root, 'sample.mp4');
  await run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=duration=1:size=64x36:rate=12', path]);
  return readFile(path);
};

const workDirs = async (dir: string) => (await readdir(dir)).filter((n) => n.startsWith('work.'));

void test('動画が返れば GIF とプロンプトの .txt を保存し、作業フォルダを消す', async () => {
  const dir = await mkdtemp(join(root, 'ok-'));
  const video = await sampleMp4();
  const ok = await createGif({ prompt: 'P', dest: join(dir, 'a.gif'), workRoot: dir, generateVideo: async () => video });
  assert.equal(ok, true);
  assert.equal(await readFile(join(dir, 'a.txt'), 'utf8'), 'P\n');
  assert.deepEqual(await workDirs(dir), []);

  const { stdout } = await run('ffmpeg', ['-v', 'error', '-i', join(dir, 'a.gif'), '-f', 'framemd5', '-']);
  const hashes = stdout
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(',').at(-1)?.trim());
  assert.equal(hashes.length, 13);
  assert.equal(hashes[0], hashes.at(-1));
  assert.notEqual(hashes[0], hashes[1]);
});

void test('動画が返らない・変換に失敗したときは false を返し、作業フォルダも .txt も残さない', async () => {
  const dir = await mkdtemp(join(root, 'ng-'));
  const none = await createGif({ prompt: 'P', dest: join(dir, 'a.gif'), workRoot: dir, generateVideo: async () => undefined });
  const broken = await createGif({
    prompt: 'P',
    dest: join(dir, 'b.gif'),
    workRoot: dir,
    generateVideo: async () => Buffer.from('not-a-video'),
  });
  assert.equal(none, false);
  assert.equal(broken, false);
  assert.deepEqual(await readdir(dir), []);
});
