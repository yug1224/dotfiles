import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

// Raycast から動かすと PATH に Homebrew が入らないので、Homebrew の場所を先に探す
const ffmpeg = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'].find((path) => existsSync(path)) ?? 'ffmpeg';

export const txtOf = (gif: string) => gif.replace(/\.gif$/, '.txt');

const PREPEND_LAST_FRAME_FOR_THUMBNAIL = 'split[x][y];[x]reverse,trim=end_frame=1,setpts=PTS-STARTPTS[last];[y]setpts=PTS-STARTPTS[all];[last][all]concat=n=2:v=1:a=0';
const GIF_PALETTE = 'split[a][b];[a]palettegen[p];[b][p]paletteuse';

type CreateGifOptions = {
  prompt: string;
  dest: string;
  workRoot: string;
  generateVideo: (prompt: string) => Promise<Buffer | undefined>;
};

export const createGif = async ({ prompt, dest, workRoot, generateVideo }: CreateGifOptions): Promise<boolean> => {
  const workDir = await mkdtemp(join(workRoot, 'work.'));
  try {
    const video = await generateVideo(prompt);
    if (!video) return false;
    const mp4 = join(workDir, 'raw.mp4');
    const gif = join(workDir, 'out.gif');
    await writeFile(mp4, video);
    const filter = `fps=12,scale=480:-1:flags=lanczos,${PREPEND_LAST_FRAME_FOR_THUMBNAIL},${GIF_PALETTE}`;
    const converted = await run(ffmpeg, ['-v', 'error', '-y', '-i', mp4, '-filter_complex', filter, '-loop', '0', gif]).then(
      () => true,
      () => false,
    );
    if (!converted || (await stat(gif)).size === 0) return false;
    await writeFile(txtOf(dest), `${prompt}\n`);
    await rename(gif, dest);
    return true;
  } catch {
    return false;
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
};
