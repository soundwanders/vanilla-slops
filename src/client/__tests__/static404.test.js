import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deadEndBodyHTML } from '../../server/utils/deadEnds.js';

// Vercel serves public/404.html itself for any path that never reaches
// Express, so it can't use the server's template or the site stylesheet: it
// carries copies of both. These keep the copies equal, so the static 404 can
// never drift from the one Express answers with.

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const page = read('../public/404.html');
const alleyCss = read('../styles/alley.css');

describe('the static 404 page', () => {
  it('carries the server\'s page-not-found body, word for word', () => {
    expect(page).toContain(deadEndBodyHTML('page'));
  });

  it('inlines alley.css byte for byte', () => {
    const block = page.match(/\/\* alley:start \*\/\n([\s\S]*?)\/\* alley:end \*\//);
    expect(block).not.toBeNull();
    expect(block[1]).toBe(alleyCss);
  });

  it('runs no script', () => {
    expect(page).not.toMatch(/<script/i);
  });

  it('stays out of search results', () => {
    expect(page).toContain('<meta name="robots" content="noindex, follow" />');
  });
});
