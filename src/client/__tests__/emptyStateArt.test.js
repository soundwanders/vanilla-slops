import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createEmptyStateHTML, renderBasicEmptyState } from '../js/ui/empty-states.js';

// The empty states borrow a character from the alley instead of an emoji.
// The sprite is decoration: an empty, aria-hidden div that world.css paints.

const source = readFileSync(fileURLToPath(new URL('../js/ui/empty-states.js', import.meta.url)), 'utf8');
const TANUKI = '<div class="empty-icon empty-icon--tanuki" aria-hidden="true"></div>';

describe('the tanuki on "nothing matched"', () => {
  it.each([
    ['search-no-results', { search: 'zzqxvj' }],
    ['all-games-filtered', { engine: 'zzz' }],
  ])('%s shows the tanuki', (type, filters) => {
    expect(createEmptyStateHTML(type, filters)).toContain(TANUKI);
  });

  it('the basic fallback shows the tanuki', () => {
    const c = {};
    renderBasicEmptyState(c);
    expect(c.innerHTML).toContain(TANUKI);
  });

  it('leaves no emoji where the tanuki stands', () => {
    for (const emoji of ['🔍', '🎛️', '🎮']) expect(source).not.toContain(emoji);
  });
});
