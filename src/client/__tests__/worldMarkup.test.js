import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The cat can't live inside the catalogue card, which clips its overflow, so
// it sits in an empty perch just before it. world.css places it from the
// card's top edge, which only holds while nothing comes between the two.

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');

describe('the homepage markup', () => {
  it('perches the cat directly before the catalogue card', () => {
    expect(html).toMatch(/<main id="app" role="main">\s*<div class="world-cat" aria-hidden="true"><\/div>\s*<section id="main-content" class="table-container"/);
  });
});
