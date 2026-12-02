import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createEmptyStateHTML } from '../js/ui/empty-states.js';

// The two "nothing matched" panels are dead ends the visitor can leave, so
// they take the accent: the dashed edge and the way out are the primary
// button's blue. The "couldn't load" panel is a failure and stays neutral.

const css = readFileSync(fileURLToPath(new URL('../styles/table.css', import.meta.url)), 'utf8');
const ruleFor = (selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp(`(^|\\n)${esc}\\s*\\{([^}]*)\\}`));
  return m ? m[2] : '';
};

describe('the search dead end', () => {
  const html = createEmptyStateHTML('search-no-results', { search: 'dfdsr' });

  it('makes Clear search the primary way out', () => {
    expect(html).toMatch(/class="btn btn-primary" data-action="clear-search"/);
  });

  it('keeps Clear all filters secondary', () => {
    expect(html).toMatch(/class="btn btn-secondary" data-action="clear-filters"/);
  });
});

describe('the filtered dead end', () => {
  it('keeps its primary Clear all filters', () => {
    const html = createEmptyStateHTML('all-games-filtered', { engine: 'GameMaker Studio' });
    expect(html).toMatch(/class="btn btn-primary" data-action="clear-filters"/);
  });
});

describe('the accent edge', () => {
  const both = '.empty-table-state.search-no-results,\n.empty-table-state.all-games-filtered';

  it('is the accent on both dead ends', () => {
    expect(ruleFor(both)).toMatch(/border-color:\s*var\(--color-action-edge\)/);
  });

  it('survives the dark theme', () => {
    const dark = '[data-theme="dark"] .empty-table-state.search-no-results,\n[data-theme="dark"] .empty-table-state.all-games-filtered';
    expect(ruleFor(dark)).toMatch(/border-color:\s*var\(--color-action-edge\)/);
  });

  it('leaves the failure panel neutral', () => {
    expect(css).not.toMatch(/\.empty-table-state\.database-empty/);
  });
});
