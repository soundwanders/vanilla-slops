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
    expect(block).toMatch(/\.launch-option:hover\s*\{[^}]*transform:\s*none/);
    expect(block).toMatch(/\.option-detail,[\s\S]*?transition:\s*none/);
  });

  it('takes a closed Details block out of the tab order', () => {
    expect(css).toMatch(/\.option-detail\s*\{[^}]*visibility:\s*hidden/);
    expect(css).toMatch(/\.launch-option\.detail-open \.option-detail\s*\{[^}]*visibility:\s*visible/);
  });

  it('lets `hidden` win over the filter and the Linux heading', () => {
    expect(css).toMatch(/\.option-filter\[hidden\],\s*\.options-tier\[hidden\]\s*\{\s*display:\s*none/);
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
