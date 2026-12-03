import { homedir } from 'node:os';
import { join } from 'node:path';

const cacheDir = join(homedir(), '.cache', 'lgtm-generator');

export const config = {
  poolSize: 3,
  cacheDir,
  poolDir: join(cacheDir, 'pool'),
  // クリップボードにはファイルの場所が入るので、コピーした GIF は別名で残す。同じパスだとクリップボード履歴で重複扱いになり、古い項目も今の GIF を指してしまう
  copiedDir: join(cacheDir, 'copied'),
  // shortcut: 新しい 30 本だけ残すので、それより古い履歴の項目は貼れなくなる。履歴を遡って使うなら増やす
  keepCopied: 30,
  lockDir: join(cacheDir, 'replenish.lock'),
  textModel: 'gemini-3.5-flash',
  videoModel: 'gemini-omni-1.2-flash',
};
