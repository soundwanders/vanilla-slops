import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The logo and every icon are drawn by scripts/art/cook.py from two pixel
// grids, a 32 and a 16. The committed files are what ship. Every size is one
// of the two drawings scaled UP by whole numbers (40 and 48 by 1.25 and 1.5,
// nearest neighbour), so a missing file or one at the wrong size would blur
// or drop pixels on some screen without failing anything else.

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const DIR = `${PUBLIC}brand/v1/`;

const SIZES = {
  'cook-32.png': 32, 'cook-40.png': 40, 'cook-48.png': 48, 'cook-64.png': 64, 'cook-96.png': 96,
  'cook-1024.png': 1024,
  'favicon-16.png': 16, 'favicon-32.png': 32,
  'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512,
};
const FILES = [...Object.keys(SIZES), 'favicon.ico'];

function pngSize(path) {
  const bytes = readFileSync(path);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

describe('the brand files', () => {
  it.each(Object.entries(SIZES))('%s exists at %ipx', (file, px) => {
    expect(existsSync(DIR + file)).toBe(true);
    expect(pngSize(DIR + file)).toEqual([px, px]);
  });

  it('are the only files in the folder', () => {
    expect(existsSync(DIR) ? readdirSync(DIR).sort() : []).toEqual([...FILES].sort());
  });

  // /brand/ is cached for a year as immutable: a redrawn cook ships in v2/.
  it('ship from one folder, the current one', () => {
    expect(existsSync(`${PUBLIC}brand/`) ? readdirSync(`${PUBLIC}brand/`) : []).toEqual(['v1']);
  });

  it('favicon.ico holds the 16, 32 and 48', () => {
    const ico = readFileSync(DIR + 'favicon.ico');
    const count = ico.readUInt16LE(4);
    const widths = Array.from({ length: count }, (_, i) => ico[6 + i * 16]);
    expect(new Set(widths)).toEqual(new Set([16, 32, 48]));
  });

  // Browsers and crawlers ask for these two by convention (the static 404
  // page has no icon links at all), so they carry the same bytes.
  it.each(['favicon.ico', 'apple-touch-icon.png'])('root /%s is the brand copy', (file) => {
    expect(existsSync(PUBLIC + file)).toBe(true);
    expect(readFileSync(PUBLIC + file).equals(readFileSync(DIR + file))).toBe(true);
  });

  it.each([...FILES.map((f) => DIR + f), `${PUBLIC}favicon.ico`, `${PUBLIC}apple-touch-icon.png`])(
    '%s carries no text metadata',
    (path) => {
      if (!existsSync(path)) throw new Error(`missing ${path}`);
      const bytes = readFileSync(path);
      for (const chunk of ['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME']) {
        expect(bytes.includes(Buffer.from(chunk, 'ascii')), chunk).toBe(false);
      }
    },
  );
});
