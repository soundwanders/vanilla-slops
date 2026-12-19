import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// The homepage once set its theme from the bundle, after the first paint: a
// dark-mode visitor saw the light theme, then body's colour transition faded
// it out. game-theme.js sets it before first paint on every page, so it must
// stay a plain render-blocking script in <head>, and it must be the only
// script that binds the toggle (two handlers flip the theme twice per click).

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(path.join(here, rel), 'utf8');

describe('the theme is set before first paint', () => {
  it('the homepage loads game-theme.js render-blocking, in <head>', () => {
    const head = read('../index.html').split('</head>')[0];
    expect(head).toMatch(/<script src="\/game-theme\.js"><\/script>/);
  });

  it('no bundled script binds the theme toggle', () => {
    const files = readdirSync(path.join(here, '../js'), { recursive: true })
      .filter((f) => f.endsWith('.js') && !f.includes('__tests__'));
    const binders = files.filter((f) => /getElementById\(['"]theme-toggle['"]\)/.test(read(`../js/${f}`)));
    expect(binders).toEqual([]);
  });
});
