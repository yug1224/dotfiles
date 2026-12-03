import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { LGTM_SUFFIX, buildBrief, buildPrompt, gagInstruction, pick, recentGags } from './prompt.ts';
import { FALLBACK_GAGS, INGREDIENTS, PLACES } from './topics.ts';

const root = await mkdtemp(join(tmpdir(), 'lgtm-prompt-'));
after(() => rm(root, { recursive: true, force: true }));

const emptyCache = async () => mkdtemp(join(root, 'cache-'));

void test('pick は乱数に応じた要素を返し、1 に近い値でも範囲を超えない', () => {
  assert.equal(
    pick(['a', 'b', 'c'], () => 0),
    'a',
  );
  assert.equal(
    pick(['a', 'b', 'c'], () => 0.999999),
    'c',
  );
});

void test('テーマが無ければ素材 2 つを合体させるお題に、場所・オチ・画風を付ける', () => {
  const brief = buildBrief('', () => 0);
  assert.equal(brief.startsWith(`fuse a ${INGREDIENTS[0]} and a ${INGREDIENTS[0]}; place: ${PLACES[0]}; payoff: `), true);
  assert.match(brief, /; visual style: /);
});

void test('テーマを指定すると素材の代わりにテーマが入る', () => {
  assert.match(
    buildBrief('寿司 ロボ', () => 0),
    /^寿司 ロボ; place: /,
  );
});

void test('recentGags は copied と pool をまたいで新しい順に 30 本、改行を空白にして 150 文字で返す', async () => {
  const cache = await emptyCache();
  await mkdir(join(cache, 'copied'));
  await mkdir(join(cache, 'pool'));
  for (let i = 1; i <= 32; i++) {
    const path = join(cache, 'copied', `${i}.txt`);
    await writeFile(path, `GAG-${String(i).padStart(2, '0')}\nline2 ${'x'.repeat(200)}`);
    await utimes(path, i, i);
  }
  const newest = join(cache, 'pool', 'new.txt');
  await writeFile(newest, 'POOL-NEWEST');
  await utimes(newest, 100, 100);
  await writeFile(join(cache, 'pool', 'a.gif'), '');

  const recent = await recentGags(cache);
  assert.equal(recent.length, 30);
  assert.equal(recent[0], 'POOL-NEWEST');
  assert.equal(recent[1]?.startsWith('GAG-32 line2 '), true);
  assert.equal(recent[1]?.length, 150);
  assert.equal(
    recent.some((gag) => gag.startsWith('GAG-03')),
    false,
  );
});

void test('recentGags は履歴のフォルダが無くても空で返す', async () => {
  assert.deepEqual(await recentGags(await emptyCache()), []);
});

void test('履歴があるときだけ、避ける指示とお題を優先する指示を足す', () => {
  assert.doesNotMatch(gagInstruction('brief', []), /recent videos/);
  const withRecent = gagInstruction('brief', ['old gag']);
  assert.match(withRecent, /The subject, place, payoff and visual style in the brief above are fixed/);
  assert.match(withRecent, /\n- old gag$/);
});

void test('ネタが書けたらそれに LGTM の締めを付ける', async () => {
  let fellBack = false;
  const prompt = await buildPrompt({
    theme: '',
    cacheDir: await emptyCache(),
    writeText: async () => 'GAG',
    onFallback: async () => {
      fellBack = true;
    },
  });
  assert.equal(prompt, `GAG ${LGTM_SUFFIX}`);
  assert.equal(fellBack, false);
});

void test('ネタが空なら通知して予備のネタを使う', async () => {
  let fellBack = 0;
  const onFallback = async () => {
    fellBack++;
  };
  const cacheDir = await emptyCache();
  const random = () => 0;
  const plain = await buildPrompt({ theme: '', cacheDir, writeText: async () => '', onFallback, random });
  assert.equal(plain, `${FALLBACK_GAGS[0]} ${LGTM_SUFFIX}`);
  const themed = await buildPrompt({ theme: '寿司 ロボ', cacheDir, writeText: async () => '', onFallback, random });
  assert.match(themed, /inspired by: 寿司 ロボ\./);
  assert.equal(fellBack, 2);
});

void test('recentGags は途中で消えたファイルを飛ばして残りを返す', async () => {
  const cache = await emptyCache();
  await mkdir(join(cache, 'pool'));
  await writeFile(join(cache, 'pool', 'ok.txt'), 'OK');
  await symlink(join(cache, 'pool', 'gone'), join(cache, 'pool', 'vanished.txt'));
  assert.deepEqual(await recentGags(cache), ['OK']);
});
