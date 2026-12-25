// Finds the light and dark files of a capture by its name: "getting-started/table" stands for
// src/assets/docs/getting-started/table-light.webp and table-dark.webp. A missing file stops the build.
import type { ImageMetadata } from 'astro';

const pictures = import.meta.glob<ImageMetadata>('../assets/docs/**/*.webp', { eager: true, import: 'default' });
const videos = import.meta.glob<string>('../assets/docs/**/*.{mp4,webm}', { eager: true, import: 'default', query: '?url' });

const find = <T>(files: Record<string, T>, name: string): T => {
  const file = files[`../assets/docs/${name}`];
  if (!file) throw new Error(`No capture src/assets/docs/${name}. The scripts are in scripts/docs-captures/.`);
  return file;
};

export const picture = (name: string) => ({ light: find(pictures, `${name}-light.webp`), dark: find(pictures, `${name}-dark.webp`) });
export const video = (name: string, theme: 'light' | 'dark') => ({
  mp4: find(videos, `${name}-${theme}.mp4`),
  webm: find(videos, `${name}-${theme}.webm`),
});

/** The width of a capture on the page: captures have two pixels for each CSS pixel. */
export const widths = (name: string, phone: boolean) => {
  const width = (of: string) => `${picture(of).light.width / 2}px`;
  return `--w: ${width(name)}; --w-phone: ${width(phone ? `${name}-phone` : name)}`;
};
