import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// options.css holds the option rows (1.9.0). These pin what a visitor would
// notice breaking: motion for someone who asked for none, a tint that fails
// contrast, and an old card rule elsewhere quietly winning over the row.

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const css = read('../styles/options.css');
const main = read('../styles/main.css');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

describe('options.css', () => {
  it('is imported after responsive.css, so it wins at equal specificity', () => {
    const imports = [...main.matchAll(/@import '([^']+)'/g)].map((m) => m[1]);
    expect(imports.indexOf('options.css')).toBe(imports.indexOf('responsive.css') + 1);
  });

  it('tints with the measured colours', () => {
    expect(css).toMatch(/\.tk-key\s*\{\s*color:\s*var\(--ice-400\)/);
    expect(css).toMatch(/\.tk-val\s*\{\s*color:\s*var\(--cream-300\)/);
    expect(css).toMatch(/\.tk-wrap\s*\{\s*color:\s*var\(--gray-400\)/);
  });

  it('stops the rise, the slide and the shift under reduced motion', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(block).toMatch(/\.launch-option\s*\{[^}]*animation:\s*none/);
    expect(block).toMatch(/\.launch-option:hover > \.option-lead,\s*\.launch-option:hover > \.option-body\s*\{[^}]*transform:\s*none/);
    expect(block).toMatch(/\.option-detail,[\s\S]*?transition:\s*none/);
  });

  it('takes a closed Details block out of the tab order', () => {
    expect(css).toMatch(/\.option-detail\s*\{[^}]*visibility:\s*hidden/);
    expect(css).toMatch(/\.launch-option\.detail-open \.option-detail\s*\{[^}]*visibility:\s*visible/);
  });

  it('lets `hidden` win over the filter and the Linux heading', () => {
    expect(css).toMatch(/\.option-filter\[hidden\],\s*\.option-chips\[hidden\],\s*\.options-tier\[hidden\]\s*\{\s*display:\s*none/);
  });
});

describe('no old card rule is left elsewhere', () => {
  it.each(['table.css', 'responsive.css', 'seo.css'])('%s styles no option row', (file) => {
    expect(strip(read(`../styles/${file}`))).not.toMatch(/\.launch-option(?![-\w])[^{]*\{/);
  });

  // seo.css keeps one spacing rule for the guide's lists; that is page chrome.
  it.each(['table.css', 'responsive.css'])('%s lays out no option list', (file) => {
    expect(strip(read(`../styles/${file}`))).not.toMatch(/\.launch-options-list[^{]*\{/);
  });
});

// A bare `tbody tr` also matches the open options row. Chrome paints its tap
// highlight over the largest enclosing hand-cursor element, and cursor
// inherits, so a hand cursor on every row lit the whole options block (2,887px
// tall for one game) on any tap inside it. The hand cursor is the game row's.
describe('a tap inside the options row lights nothing but the control', () => {
  const bare = /tbody tr(?![.[\w-])/;
  it.each(['table.css', 'responsive.css'])('%s gives no bare table row a hand cursor', (file) => {
    for (const [, selector, body] of strip(read(`../styles/${file}`)).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      for (const sel of selector.split(',')) {
        if (!bare.test(sel)) continue;
        expect(body, sel.trim()).not.toMatch(/cursor:\s*pointer/);
      }
    }
  });
});

// The command box is the dark code panel in both themes and its text is light.
// A focus or hover rule that swapped in --color-interactive-hover (#f3eee4 in
// light) left light text on a pale box: unreadable at the moment of copying.
describe('the command box keeps its panel', () => {
  const rules = (file) => [...strip(read(`../styles/${file}`)).matchAll(/([^{}]*\.option-command[^{}]*:(?:hover|focus|focus-visible|active)[^{}]*)\{([^}]*)\}/g)];

  it.each(['table.css', 'responsive.css', 'options.css'])('%s changes no command background on hover, focus or press', (file) => {
    for (const [, selector, body] of rules(file)) {
      if (/\.copy-indicator/.test(selector)) continue;
      expect(body, selector.trim()).not.toMatch(/background(-color)?\s*:/);
    }
  });
});

// How it works and the guide style every <code> in their prose sections (a
// pale pill, nowrap). The guide's option rows sit inside those sections, and
// the pill landed inside the dark command box.
describe('prose code styling stays out of the command box', () => {
  const body = (sel) => {
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (css.match(new RegExp(`(^|\\n)${esc}\\s*\\{([^}]*)\\}`)) || [])[2] || '';
  };

  it('resets the command code inside a row', () => {
    const b = body('.launch-option .option-command code');
    expect(b).toMatch(/background:\s*none/);
    expect(b).toMatch(/border:\s*0/);
    expect(b).toMatch(/padding:\s*0/);
  });

  it('still lets a long command wrap', () => {
    expect(body('.launch-option .option-command code.command-wraps')).toMatch(/white-space:\s*normal/);
  });

  it('lets an Example wrap on a narrow screen', () => {
    expect(body('.option-usage-row dd code')).toMatch(/white-space:\s*normal/);
  });
});

describe('review fixes (1.9.0)', () => {
  const read2 = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

  // Without script nothing can open Details, so it stays open and the toggle
  // goes; the collapse applies only once a script has marked the page.
  it('collapses Details only on a page with script', () => {
    expect(css).toMatch(/\.has-js \.option-detail\s*\{[^}]*grid-template-rows:\s*0fr[^}]*visibility:\s*hidden/);
    expect(css).toMatch(/html:not\(\.has-js\) \.option-detail-toggle\s*\{\s*display:\s*none/);
    expect(strip(css)).not.toMatch(/(^|\n)\.option-detail\s*\{[^}]*visibility:\s*hidden/);
  });

  it('marks the page before first paint on the server-rendered pages', () => {
    expect(read2('../public/game-theme.js')).toMatch(/classList\.add\('has-js'\)/);
  });

  it('marks the page on the homepage', () => {
    expect(read2('../js/ui/table.js')).toMatch(/classList\.add\('has-js'\)/);
  });

  it('keeps reduced motion ahead of the script-gated transition', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(block).toMatch(/\.has-js \.option-detail,/);
  });

  // `both` held the last keyframe's transform: none, which outranks the hover's
  // translateX, so the shift never ran.
  it('lets the hover shift run after the rows rise in', () => {
    expect(css).toMatch(/animation:\s*optionRise 350ms ease backwards/);
  });

  it('gives the Linux heading the full width in the homepage phone layout', () => {
    expect(css).toMatch(/\.options-tier\s*\{[^}]*width:\s*100%/);
  });
});

// Moving the hovered row itself let a pointer parked on its left edge fall off
// it, unhover, slide back under the pointer and hover again: a flicker. The
// row's box stays put; its contents shift.
describe('the hover shift', () => {
  it('moves the row contents, never the row box under the pointer', () => {
    expect(strip(css)).not.toMatch(/\.launch-option:hover\s*\{[^}]*transform/);
    expect(css).toMatch(/\.launch-option:hover > \.option-lead,\s*\.launch-option:hover > \.option-body\s*\{\s*transform:\s*translateX\(2px\)/);
  });
});

// 1.10.0: two columns where the block is wide enough, chips in the header.
describe('the layout bands and the chips', () => {
  it('reads its width from the block around the lists, not the list', () => {
    expect(css).toMatch(/\.options-block\s*\{[^}]*container-type:\s*inline-size/);
    expect(strip(css)).not.toMatch(/\.launch-options-list\s*\{[^}]*container-type/);
  });

  it('goes to two columns, row by row, from 52rem of block', () => {
    const band = css.slice(css.indexOf('@container (min-width: 52rem)'));
    expect(band).toMatch(/\.launch-options-list\s*\{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
  });

  it('sets the tile side by side again from 69rem, when each column is wide enough', () => {
    expect(css).toMatch(/@container \(min-width: 69rem\)\s*\{\s*\.launch-option\s*\{\s*grid-template-columns:\s*minmax\(0, 15rem\) minmax\(0, 1fr\)/);
  });

  it('fills the chosen chip with the action blue', () => {
    expect(css).toMatch(/\.option-chip\[aria-pressed="true"\]\s*\{[^}]*background:\s*var\(--color-action\)[^}]*color:\s*var\(--color-on-action\)/);
  });

  it('lets `hidden` win over the chips too', () => {
    expect(css).toMatch(/\.option-chips\[hidden\]/);
  });
});

describe('the wide options section on server pages', () => {
  const seo = strip(readFileSync(fileURLToPath(new URL('../styles/seo.css', import.meta.url)), 'utf8'));

  it('runs up to 76rem, centred on the page column, never past the window', () => {
    expect(seo).toMatch(/\.game-options\s*\{[^}]*--wide:\s*min\(76rem, 100vw - 4rem\)[^}]*width:\s*max\(100%, var\(--wide\)\)[^}]*margin-left:\s*min\(0px, calc\(\(100% - var\(--wide\)\) \/ 2\)\)/);
  });
});
