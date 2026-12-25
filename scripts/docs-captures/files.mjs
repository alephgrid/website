// Shared by the capture scripts: writes the pictures and clips, and records each one in the manifest.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const assets = new URL('../../src/assets/docs/', import.meta.url).pathname;
const manifest = join(assets, 'manifest.json');
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';
const LIMIT = { still: 150_000, video: 1_500_000, width: 1600 };

/** Records what the browser draws, at full resolution, with the time of each frame. */
export async function record(page, folder) {
  const session = await page.context().newCDPSession(page);
  const frames = [];
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = join(folder, `frame-${String(frames.length).padStart(5, '0')}.png`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    frames.push({ file, at: metadata.timestamp });
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await session.send('Page.startScreencast', { format: 'png', maxWidth: 4000, maxHeight: 4000, everyNthFrame: 1 });
  return {
    async stop() {
      const end = Date.now() / 1000;
      await session.send('Page.stopScreencast');
      // Each frame stays until the next one came: the clip runs at the speed of the app.
      const list = frames.map(({ file, at }, i) => `file '${file}'\nduration ${Math.max(0.001, (frames[i + 1]?.at ?? end) - at).toFixed(4)}`);
      list.push(`file '${frames.at(-1).file}'`);
      const index = join(folder, 'frames.txt');
      writeFileSync(index, `${list.join('\n')}\n`);
      return index;
    },
  };
}

export function saver({ page, script, version }) {
  const name = page.split('/').pop();
  const folder = join(assets, name);
  mkdirSync(folder, { recursive: true });
  const made = [];
  const note = (file, shows, limit) => {
    const bytes = statSync(join(folder, file)).size;
    if (bytes > limit) throw new Error(`${file} is ${bytes} bytes; the limit is ${limit}`);
    made.push({ file: `${name}/${file}`, page, shows, app: version, date: new Date().toLocaleDateString('sv-SE'), script });
    console.log(`${file}  ${Math.round(bytes / 1000)} KB`);
  };
  const run = (...args) => execFileSync(ffmpeg, ['-v', 'error', '-y', ...args]);

  const still = async (id, shows, png) => {
    const { width } = await sharp(png).metadata();
    if (width > LIMIT.width) throw new Error(`${id} is ${width} px wide; the limit is ${LIMIT.width}`);
    await sharp(png).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(join(folder, `${id}.webp`));
    note(`${id}.webp`, shows, LIMIT.still);
  };

  return {
    still,
    /** `last` is a screenshot of the final state. It stands for the clip until it plays. */
    async clip(id, shows, index, last) {
      const input = ['-f', 'concat', '-safe', '0', '-i', index, '-an', '-map_metadata', '-1'];
      const colours = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
      const filter = ['-vf', 'fps=30,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'];
      run(...input, ...filter, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', ...colours, '-movflags', '+faststart', join(folder, `${id}.mp4`));
      run(...input, ...filter, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', ...colours, join(folder, `${id}.webm`));
      note(`${id}.mp4`, shows, LIMIT.video);
      note(`${id}.webm`, shows, LIMIT.video);
      await still(id, `${shows}: the final state`, last);
    },
        /** Replaces the entries of this page, and keeps those of the others. */
    finish() {
      const old = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : [];
      const all = [...old.filter((entry) => entry.page !== page), ...made].sort((a, b) => a.file.localeCompare(b.file));
      writeFileSync(manifest, `${JSON.stringify(all, null, 2)}\n`);
    },
  };
}
