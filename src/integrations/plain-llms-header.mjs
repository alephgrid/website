// Runs after the build, on the files in dist.
// The docs plugin starts llms-full.txt and llms-small.txt with one sentence between <SYSTEM> tags.
// Some readers take those tags for HTML and stop. The sentence stays; the tags go.
// It also pads the cells of every table to one width, which more than doubles the size of the function
// reference. The padding goes; the text of the cells stays.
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
          const plain = text
            .replace(/^<SYSTEM>(.*?)<\/SYSTEM>/, '$1')
            .replace(/^\|.*\|$/gm, (row) => row.replace(/ {2,}(?=\|)/g, ' ').replace(/(?<=\| )-+(?= \|)/g, '-'));
          if (plain !== text) {
            await writeFile(file, plain);
            logger.info(`${name}: first line without tags, tables without padding`);
          }
        }
      },
    },
  };
}
