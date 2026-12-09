import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// One action blue for every filled control that carries text (1.10.0). The
// old buttons sat on a light-to-dark gradient whose middle, where the label
// sat, was the worst blue for either text colour: white 4.1:1, near-black
// 4.33:1. The applied option chip put white text on the dark theme's #45c4ff,
// about 2:1.

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = read('../styles/tokens.css');
const block = (selector) => {
  const start = tokens.indexOf(`${selector} {`);
  return tokens.slice(start, tokens.indexOf('\n}', start));
};
const token = (scope, name) => {
  const m = scope.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`--${name} is not a six-digit hex in this block`);
  return m[1];
};
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const LIGHT = block(':root');
const DARK = block('[data-theme="dark"]');

describe('the action blue', () => {
  it.each([['light', LIGHT], ['dark', DARK]])('carries its text at AAA in the %s theme, at rest and on hover', (_, scope) => {
    const on = token(scope, 'color-on-action');
    expect(contrast(on, token(scope, 'color-action'))).toBeGreaterThanOrEqual(7);
    expect(contrast(on, token(scope, 'color-action-hover'))).toBeGreaterThanOrEqual(7);
  });

  it.each([['light', LIGHT], ['dark', DARK]])('has an edge that stands off the %s page at 3:1', (_, scope) => {
    for (const surface of ['color-background', 'color-surface', 'color-surface-raised']) {
      expect(contrast(token(scope, 'color-action-edge'), token(scope, surface)), surface).toBeGreaterThanOrEqual(3);
    }
  });
});

// Every filled control with text, by file and selector. Each must take the
// action blue, never the gradient or the theme accent.
const CONTROLS = [
  // Outlined at rest (1.12.0); it fills while open, focused or under the pointer.
  ['table.css', '.launch-options-btn:focus-visible'],
  ['table.css', '.btn-primary'],
  ['table.css', '.table-error-retry'],
  ['table.css', '.suggestion-chip:hover'],
  ['table.css', '.toggle-checkbox:checked + .toggle-slider'],
  ['components.css', '.pagination-btn-active'],
  ['components.css', '.pagination-btn-go'],
  ['components.css', '.ob-chip.is-applied'],
  ['accessibility.css', '.skip-link'],
  ['seo.css', '.dead-end-search button'],
  ['options.css', '.homing-hide'],
  ['options.css', '.option-chip[aria-pressed="true"]'],
];

describe('the sweep', () => {
  const rule = (file, selector) => {
    const css = strip(read(`../styles/${file}`));
    const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = css.match(new RegExp(`(^|\\n|\\})\\s*${esc}\\s*\\{([^}]*)\\}`));
    return m ? m[2] : null;
  };

  it.each(CONTROLS)('%s %s fills with the action blue', (file, selector) => {
    const body = rule(file, selector);
    expect(body, `${selector} not found`).not.toBeNull();
    expect(body).toMatch(/background(-color)?:\s*var\(--color-action\)/);
  });

  it('leaves no button on the old gradient', () => {
    for (const file of ['table.css', 'components.css', 'responsive.css', 'seo.css', 'options.css', 'accessibility.css']) {
      const css = strip(read(`../styles/${file}`));
      for (const m of css.matchAll(/([^{}]*)\{([^}]*gradient-accent[^}]*)\}/g)) {
        expect(m[1], `${file}: ${m[1].trim()}`).not.toMatch(/btn|button|chip|pagination/);
      }
      expect(css, file).not.toMatch(/linear-gradient\(135deg, var\(--brand-500\) 0%, var\(--brand-700\) 100%\)/);
    }
  });

  it('gives the "nothing matched" edge the same edge colour as the buttons', () => {
    const css = strip(read('../styles/table.css'));
    expect(css).toMatch(/\.empty-table-state\.search-no-results,\s*\.empty-table-state\.all-games-filtered\s*\{[^}]*border-color:\s*var\(--color-action-edge\)/);
  });
});

describe('the copy pulse', () => {
  it('rings the command box instead of filling it', () => {
    const css = strip(read('../styles/animations.css'));
    for (const name of ['copySuccessAnimation', 'copyFailedAnimation']) {
      const body = css.slice(css.indexOf(`@keyframes ${name}`), css.indexOf('@keyframes', css.indexOf(`@keyframes ${name}`) + 5));
      expect(body, name).not.toMatch(/background/);
      expect(body, name).toMatch(/box-shadow/);
    }
  });
});

describe('the homing bar and the open game', () => {
  const css = strip(read('../styles/options.css'));

  it('hides with the hidden attribute', () => {
    expect(css).toMatch(/\.homing-bar\[hidden\]\s*\{\s*display:\s*none/);
  });

  it('glows the open game in the action edge colour', () => {
    expect(css).toMatch(/tr\.is-active-game > td\s*\{[^}]*var\(--color-action-edge\)/);
  });

  it('does not slide in under reduced motion', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(block).toMatch(/\.homing-inner\s*\{\s*animation:\s*none/);
  });
});
