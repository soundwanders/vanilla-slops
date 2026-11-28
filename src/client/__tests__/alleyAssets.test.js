import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALLEY_FILES, TOUCH_FILES } from './alleyFiles.js';

// The ramen-alley scene on every dead-end page is a stack of PNG layers that
// CSS animates (alley.css). scripts/art/ramen-alley.py draws them; the
// committed files are what ship. A missing layer or one drawn at the wrong
// size would blank or shear part of the scene without failing anything else.

const DIR = fileURLToPath(new URL('../public/alley/v2/', import.meta.url));

// Sprite sheets are frames side by side; the rain tiles are two frames tall.
const SIZES = {
  'steam.png': [2560, 112], 'ripples.png': [1280, 112],
  'rain-far.png': [160, 224], 'rain-near.png': [160, 224],
  // The homepage's touches: three 12x20 frames of the cat on the ledge,
  'cat-ledge.png': [36, 20], 'cat-ledge-moon.png': [36, 20],
  // the tanuki leaning on its counter, and the 503's CLOSED sign.
  'tanuki-counter.png': [21, 15], 'closed-sign.png': [25, 13],
};

const ALL_FILES = [...ALLEY_FILES, ...TOUCH_FILES];

function pngSize(file) {
  const bytes = readFileSync(DIR + file);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

describe('the alley scene\'s layers', () => {
  it.each(ALL_FILES)('%s exists at its size', (file) => {
    expect(existsSync(DIR + file)).toBe(true);
    expect(pngSize(file)).toEqual(SIZES[file] || [160, 112]);
  });

  it('are the only files in the folder', () => {
    expect(existsSync(DIR) ? readdirSync(DIR).sort() : []).toEqual([...ALL_FILES].sort());
  });

  // A redrawn scene moves to a new folder, because the old one is cached for a
  // year as immutable. Only the current folder ships.
  it('ship from one folder, the current one', () => {
    expect(readdirSync(fileURLToPath(new URL('../public/alley/', import.meta.url)))).toEqual(['v2']);
  });
});
