import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { FALLBACK_GAGS, INGREDIENTS, PAYOFFS, PLACES, WEIGHTED_STYLES, themeFallbackGag } from './topics.ts';

export type Random = () => number;

const RECENT_LIMIT = 30;
const RECENT_CHARS = 150;

export const LGTM_SUFFIX =
  'Make it a short, seamlessly looping GIF. At 1 second, huge bold white "LGTM" with a thick black outline slams onto the screen and stays readable until the end. No other text, captions, logos or watermarks, and no celebrities or recognizable real individuals.';

export const pick = <T>(items: readonly T[], random: Random = Math.random): T => items[Math.floor(random() * items.length)] as T;

export const buildBrief = (theme: string, random: Random = Math.random): string => {
  const subject = theme || `fuse a ${pick(INGREDIENTS, random)} and a ${pick(INGREDIENTS, random)}`;
  return `${subject}; place: ${pick(PLACES, random)}; payoff: ${pick(PAYOFFS, random)}; visual style: ${pick(WEIGHTED_STYLES, random)}`;
};

const readIfStillExists = (path: string): Promise<string> => readFile(path, 'utf8').catch(() => '');

export const recentGags = async (cacheDir: string): Promise<string[]> => {
  const files = await Promise.all(
    ['copied', 'pool'].map(async (sub) => {
      const dir = join(cacheDir, sub);
      const names = await readdir(dir).catch(() => []);
      return Promise.all(
        names
          .filter((name) => name.endsWith('.txt'))
          .map(async (name) => {
            const path = join(dir, name);
            const info = await stat(path).catch(() => undefined);
            return info ? [{ path, mtime: info.mtimeMs }] : [];
          }),
      );
    }),
  );
  const newest = files
    .flat(2)
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, RECENT_LIMIT);
  const gags = await Promise.all(newest.map(({ path }) => readIfStillExists(path)));
  return gags.filter(Boolean).map((gag) => gag.replaceAll('\n', ' ').slice(0, RECENT_CHARS));
};

export const gagInstruction = (brief: string, recent: readonly string[]): string => {
  const base = `Write one prompt for a 3-second AI-generated video used as an LGTM (code review approved) reaction GIF, aimed at Gen Alpha 'brainrot' taste. Star an ORIGINAL absurd surreal hybrid creature, never an existing meme or franchise character, with maximum visual stimulation. Structure: a setup at 0-1s, then an over-the-top payoff at 1-3s. Use this brief and build the scene, the setup and the effects around it: ${brief}. Avoid the cliches of an empty dark void, a creature just staring at the camera, and lasers shooting from its eyes. Do not mention any text, captions or logos; they are added separately. No dialogue, no real people. Output only the prompt in English, under 80 words.`;
  if (recent.length === 0) return base;
  return `${base}
These are the openings of recent videos. Do not reuse their creature designs, and do not copy their wording, opening phrase or sentence structure. The subject, place, payoff and visual style in the brief above are fixed; follow them even if a recent video used the same ones:
${recent.map((gag) => `- ${gag}`).join('\n')}`;
};

type BuildPromptOptions = {
  theme: string;
  cacheDir: string;
  writeText: (instruction: string) => Promise<string>;
  onFallback: () => Promise<void>;
  random?: Random;
};

export const buildPrompt = async ({ theme, cacheDir, writeText, onFallback, random = Math.random }: BuildPromptOptions): Promise<string> => {
  const instruction = gagInstruction(buildBrief(theme, random), await recentGags(cacheDir));
  let gag = await writeText(instruction);
  if (!gag) {
    await onFallback();
    gag = theme ? themeFallbackGag(theme) : pick(FALLBACK_GAGS, random);
  }
  return `${gag} ${LGTM_SUFFIX}`;
};
