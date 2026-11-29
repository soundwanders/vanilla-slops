import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Placeholder text is the only label some of these fields have while empty,
// so it is held to AA's 4.5:1 like any other text. Before 1.8.4 the search
// placeholder measured 3.54:1 (light) and 3.89:1 (dark).

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const tokens = read('../styles/tokens.css');
const table = read('../styles/table.css');

const block = (selector) => {
  const start = tokens.indexOf(`${selector} {`);
  return tokens.slice(start, tokens.indexOf('\n}', start));
};
const LIGHT = block(':root');
const DARK = block('[data-theme="dark"]');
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
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Each surface a placeholder sits on: the search fields and the dead-end
// search box (surface-input), and the option filter (surface-subtle).
const SURFACES = ['color-surface-input', 'color-surface-subtle'];

describe.each([['light', LIGHT], ['dark', DARK]])('placeholders in the %s theme', (_, scope) => {
  const placeholder = token(scope, 'color-text-placeholder');

  it.each(SURFACES)('pass AA on --%s', (surface) => {
    expect(contrast(placeholder, token(scope, surface))).toBeGreaterThanOrEqual(4.5);
  });

  it('still read lighter than typed text', () => {
    expect(contrast(placeholder, token(scope, 'color-text-primary'))).toBeGreaterThanOrEqual(1.5);
  });
});

describe('the option filter', () => {
  it('uses the placeholder token, not the browser default', () => {
    expect(table).toMatch(/\.option-filter-input::placeholder\s*\{[^}]*color:\s*var\(--color-text-placeholder\)/);
  });
});
