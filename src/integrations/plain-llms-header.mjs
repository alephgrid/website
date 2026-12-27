// Runs after the build, on the files in dist.
// The docs plugin starts llms-full.txt and llms-small.txt with one sentence between <SYSTEM> tags.
// Some readers take those tags for HTML and stop. The sentence stays; the tags go.
import { readFile, writeFile } from 'node:fs/promises';

const FILES = ['llms-full.txt', 'llms-small.txt'];

/** @returns {import('astro').AstroIntegration} */
export default function plainLlmsHeader() {
  return {
    name: 'plain-llms-header',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        for (const name of FILES) {
          const file = new URL(name, dir);
          let text;
          try {
            text = await readFile(file, 'utf8');
          } catch {
            continue; // the plugin did not write this one
          }
          const plain = text.replace(/^<SYSTEM>(.*?)<\/SYSTEM>/, '$1');
          if (plain !== text) {
            await writeFile(file, plain);
            logger.info(`${name}: first line without tags`);
          }
        }
      },
    },
  };
}
