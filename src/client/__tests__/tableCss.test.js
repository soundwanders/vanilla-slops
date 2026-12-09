import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { strip, mediaBlocks, rules } from './cssRules.js';

// The homepage table, 1.12.0. Twenty identical filled Options buttons were the
// loudest thing on the page; the column headers outshouted the data; a gear sat
// beside every engine, "Unknown" included; dates were set as code.

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const table = strip(read('../styles/table.css'));
const tokens = read('../styles/tokens.css');
const body = (sel, text = table) => (rules(text).find(([s]) => s === sel) || [])[1];

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const scope = (sel) => tokens.slice(tokens.indexOf(`${sel} {`), tokens.indexOf('\n}', tokens.indexOf(`${sel} {`)));
const hex = (block, name) => {
  const ref = block.match(new RegExp(`--${name}:\\s*([^;]+);`))[1].trim();
  const v = ref.match(/^var\(--([\w-]+)\)$/);
  if (!v) return ref;
  return (block.match(new RegExp(`--${v[1]}:\\s*(#[0-9a-fA-F]{6})`)) || tokens.match(new RegExp(`--${v[1]}:\\s*(#[0-9a-fA-F]{6})`)))[1];
};

describe('the Options button', () => {
  it('rests as an outline in the action ink, not a fill', () => {
    const b = body('.launch-options-btn');
    expect(b).toMatch(/background:\s*none/);
    expect(b).toMatch(/color:\s*var\(--color-action-ink\)/);
    expect(b).toMatch(/border:\s*1px solid color-mix\(in srgb, var\(--color-action-ink\) \d+%, transparent\)/);
    expect(b).not.toMatch(/box-shadow:\s*var/);
  });

  it.each([[':root'], ['[data-theme="dark"]']])('keeps its ink at AA on the table surface in %s', (sel) => {
    const s = scope(sel);
    expect(contrast(hex(s, 'color-action-ink'), hex(s, 'color-surface'))).toBeGreaterThanOrEqual(4.5);
  });

  // On a phone nothing is hovered: the fill on .loading is what answers the tap
  // at once, before the options arrive and aria-expanded turns true.
  it('fills the moment it is pressed, while open, and under keyboard focus', () => {
    expect(body('.launch-options-btn[aria-expanded="true"],\n.launch-options-btn.loading,\n.launch-options-btn:focus-visible')).toMatch(/background:\s*var\(--color-action\)/);
  });

  it('fills when the pointer is anywhere on its row, only where hover exists', () => {
    const hover = mediaBlocks(table, /\(hover:\s*hover\)/).map(([, b]) => b).join('\n');
    expect(hover).toMatch(/\.game-row:hover \.launch-options-btn,\s*\.launch-options-btn:hover\s*\{[^}]*background:\s*var\(--color-action\)/);
    expect(table.replace(/@media[^{]*\(hover:\s*hover\)[^{]*\{[\s\S]*?\n\}/g, '')).not.toMatch(/\.game-row:hover \.launch-options-btn/);
  });

  it('shows its count after a hairline, not on a white chip', () => {
    const b = body('.launch-options-btn .options-count');
    expect(b).toMatch(/background:\s*none/);
    expect(b).toMatch(/border-left:\s*1px solid/);
  });
});

describe('the column headers sit under the data', () => {
  it('are small and muted', () => {
    const b = body('.games-table th');
    expect(b).toMatch(/color:\s*var\(--color-text-tertiary\)/);
    expect(b).toMatch(/font-weight:\s*var\(--font-weight-semibold\)/);
  });

  it('show a sort arrow only on the sorted column, under the pointer or under focus', () => {
    expect(body('.sort-indicator')).toMatch(/opacity:\s*0;/);
    expect(table).toMatch(/\.games-table th\.sort-active \.sort-indicator\s*\{[^}]*opacity:\s*1/);
    expect(table).toMatch(/\.games-table th\.sortable:hover \.sort-indicator,\s*\.games-table th\.sortable:focus-visible \.sort-indicator\s*\{[^}]*opacity:\s*0\.8/);
  });

  it('get no shaded patch on hover', () => {
    expect(body('.games-table th.sortable:hover')).not.toMatch(/background/);
  });
});

describe('the cells', () => {
  it('are styled by class, never by column position', () => {
    expect(table).not.toMatch(/\.games-table td:nth-child/);
  });

  it('put no gear beside the engine', () => {
    expect(table).not.toMatch(/⚙/);
  });

  it('set dates in the body font with even numerals', () => {
    const b = body('.game-date-cell');
    expect(b).not.toMatch(/font-family/);
    expect(b).toMatch(/font-variant-numeric:\s*tabular-nums/);
    // The size of its neighbours: on the phone card an sm date stood 2px
    // taller than Studio and Engine beside it.
    expect(b).not.toMatch(/font-size/);
  });

  it('show a differing publisher quieter than the developer', () => {
    expect(body('.studio-pub')).toMatch(/color:\s*var\(--color-text-tertiary\)/);
  });

  it('keep the Steam mark beside a title that wraps', () => {
    expect(body('.game-title')).toMatch(/display:\s*block/);
    expect(table).not.toMatch(/\.game-title\s*\{[^}]*display:\s*(inline-)?flex/);
  });

  // Chrome may break a line before an inline-flex box even with no space in
  // front of it, so a title that exactly filled its line left the mark alone
  // on the next one (769px, "Grand Theft Auto V Legacy"). The title reserves
  // the mark's room in its own padding and the mark pulls back into it: the
  // mark adds no width, so nothing can push it onto a line of its own.
  it('never leave the Steam mark alone on a line', () => {
    expect(body('.game-page-link')).toMatch(/padding-right:\s*calc\(1\.05em \+ var\(--space-2\)\)/);
    const mark = body('.steam-link');
    expect(mark).toMatch(/display:\s*inline-flex/);
    expect(mark).toMatch(/width:\s*1\.05em/);
    expect(mark).toMatch(/margin-left:\s*-1\.05em/);
    // No whitespace between the two links, which would be a break opportunity.
    const js = read('../js/ui/table.js');
    expect(js).toMatch(/>\$\{title\}<\/a><a href="https:\/\/store\.steampowered\.com/);
  });

  // Row controls answer a pointer with their own ink, never a tinted patch.
  it('colour the Steam mark under the pointer without a patch behind it', () => {
    const hover = rules(table).filter(([sel]) => /\.steam-link:(hover|focus-visible)/.test(sel));
    expect(hover.length).toBeGreaterThan(0);
    for (const [, b] of hover) expect(b).not.toMatch(/background/);
  });

  // The game row's button cell shares .launch-options-cell with the open
  // panel, whose 28px sides (!important) left the 140px button 1px from the
  // card's edge at 769px.
  it('give the Options button its cell at tablet widths', () => {
    const tablet = mediaBlocks(table, /min-width:\s*769px\)\s*and\s*\(max-width:\s*1024px/).map(([, b]) => b).join('\n');
    expect(body('.game-row .launch-options-cell', tablet)).toMatch(/padding-inline:\s*var\(--space-3\)\s*!important/);
  });

  it('weight five tablet columns to 100%', () => {
    const tablet = mediaBlocks(table, /min-width:\s*769px\)\s*and\s*\(max-width:\s*1024px/).map(([, b]) => b).join('\n');
    const widths = [...tablet.matchAll(/th:nth-child\((\d)\)\s*\{\s*width:\s*(\d+)%/g)];
    expect(widths.map((m) => Number(m[1]))).toEqual([1, 2, 3, 4, 5]);
    expect(widths.reduce((s, m) => s + Number(m[2]), 0)).toBe(100);
  });

  // The widest date, "May 28, 2020", measured 92px at 769px, the narrowest
  // table width; with 12px padding each side it needs 116 of the 767px table,
  // 15.1%. Below 16% it wrapped onto two lines.
  it('give the release date one line at 769px', () => {
    const tablet = mediaBlocks(table, /min-width:\s*769px\)\s*and\s*\(max-width:\s*1024px/).map(([, b]) => b).join('\n');
    const date = Number(tablet.match(/th:nth-child\(3\)\s*\{\s*width:\s*(\d+)%/)[1]);
    expect(767 * date / 100 - 24).toBeGreaterThanOrEqual(92);
  });
});
