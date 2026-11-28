import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TOUCH_FILES } from './alleyFiles.js';

// world.css paints the alley's small touches on the homepage. These pin what
// a visitor would notice breaking: a missing or blurred sprite, a cat that
// floats off the card or sits on a control, motion for someone who asked for
// none, and a blink faster than the scene's own.

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const css = read('../styles/world.css');
const mainCss = read('../styles/main.css');
const rule = (selector) => {
  const m = css.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
  return m ? m[2] : '';
};

describe('world.css', () => {
  it('is imported by main.css, after alley.css', () => {
    expect(mainCss).toMatch(/@import 'alley\.css';\s*@import 'world\.css';/);
  });

  it('uses only files that exist, and every one of them', () => {
    const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, ''));
    for (const u of urls) expect(u).toMatch(/^\/alley\/v1\/[a-z-]+\.png$/);
    expect([...new Set(urls.map((u) => u.replace('/alley/v1/', '')))].sort()).toEqual([...TOUCH_FILES].sort());
  });

  it('keeps every pixel square', () => {
    expect(css).toContain('image-rendering: pixelated');
  });
});

describe('the cat on the catalogue', () => {
  it('sits the cat at 2x, and at 3x from 560px', () => {
    expect(rule('.world-cat')).toMatch(/--cs:\s*2;/);
    expect(css).toMatch(/@media \(min-width: 560px\)\s*\{\s*\.world-cat\s*\{\s*--cs:\s*3;/);
  });

  it('draws one 12x20 frame, paws one pixel over the edge', () => {
    const r = rule('.world-cat::before');
    expect(r).toMatch(/width:\s*calc\(12px \* var\(--cs\)\)/);
    expect(r).toMatch(/height:\s*calc\(20px \* var\(--cs\)\)/);
    expect(r).toMatch(/top:\s*calc\(-13px \* var\(--cs\)\)/);
    expect(r).toMatch(/background-size:\s*calc\(36px \* var\(--cs\)\) calc\(20px \* var\(--cs\)\)/);
  });

  // Sort is as wide as its text, which follows the root font size: about
  // 11.25rem with the webfont, 12rem with the fallback. A fixed px offset sat
  // the cat on Sort for anyone with their text set to 125% or more.
  it('keeps clear of the header: 44px in on phones, beside Sort at any text size', () => {
    expect(rule('.world-cat::before')).toMatch(/right:\s*44px/);
    const desktop = css.match(/@media \(min-width: 769px\)\s*\{\s*\.world-cat::before\s*\{([^}]*)\}/);
    expect(desktop).not.toBeNull();
    expect(desktop[1]).toMatch(/right:\s*204px;\s*right:\s*round\(12\.75rem, 1px\);/);
  });

  it('never takes a click, and is not stacked under the card', () => {
    const r = rule('.world-cat');
    expect(r).toMatch(/pointer-events:\s*none/);
    expect(r).toMatch(/z-index:\s*1/);
    expect(r).toMatch(/position:\s*relative/);
    expect(r).toMatch(/height:\s*0/);
  });

  it('takes the moonlit sheet in the dark theme', () => {
    expect(css).toMatch(/\[data-theme="dark"\] \.world-cat::before\s*\{\s*background-image:\s*url\(\/alley\/v1\/cat-ledge-moon\.png\)/);
  });

  it('blinks twice a 6.1s cycle, never faster', () => {
    expect(rule('.world-cat::before')).toContain('world-cat-blink 6.1s step-end infinite');
    const frames = css.match(/@keyframes world-cat-blink\s*\{((?:\s*[\d.]+%\s*\{[^}]*\})*)\s*\}/);
    expect(frames).not.toBeNull();
    expect([...frames[1].matchAll(/([\d.]+)%/g)].map((m) => m[1])).toEqual(['0', '86', '88', '92', '94']);
  });

  it('glances up at the search box while it holds text', () => {
    const r = rule('body:has(#searchInput:not(:placeholder-shown)) .world-cat::before');
    expect(r).toMatch(/animation:\s*none/);
    expect(r).toMatch(/background-position-x:\s*calc\(-24px \* var\(--cs\)\)/);
  });

  // On phones #app guards against sideways overflow. With `hidden` that also
  // clips vertically, which cut the cat off at the card's edge, leaving only
  // its paws and tail. `clip` guards the one axis. A browser without `clip`
  // gets no cat rather than that stub.
  it('is not cut off by the page on phones', () => {
    const mobile = read('../styles/responsive.css').match(/\n {2}#app \{([^}]*)\}/);
    expect(mobile).not.toBeNull();
    expect(mobile[1]).toMatch(/overflow-x:\s*clip !important/);
    expect(mobile[1]).not.toMatch(/overflow-x:\s*hidden/);
    expect(css).toMatch(/@supports not \(overflow: clip\)\s*\{\s*\.world-cat\s*\{\s*display:\s*none/);
  });

  // `hidden` also made #app hold its children's margins. `clip` does not, so
  // the pagination's bottom margin collapsed through it and the footer rose
  // 24px. flow-root holds them again without clipping anything.
  it('keeps the space above the footer on phones', () => {
    const mobile = read('../styles/responsive.css').match(/\n {2}#app \{([^}]*)\}/);
    expect(mobile[1]).toMatch(/display:\s*flow-root/);
  });

  it('holds still for reduced motion, and stays out of print', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.world-cat::before\s*\{\s*animation:\s*none/);
    expect(css).toMatch(/@media print\s*\{\s*\.world-cat\s*\{\s*display:\s*none/);
  });
});

describe('the tanuki on "nothing matched"', () => {
  // .empty-icon floats and sits at 0.7 opacity for the emoji it used to hold.
  // Either would resample or dim the sprite, so the tanuki undoes both.
  it('paints the tanuki whole: 4x, 5x from 560px, never dimmed or floated', () => {
    const r = rule('.empty-icon--tanuki');
    expect(r).toMatch(/--ts:\s*4;/);
    expect(r).toMatch(/width:\s*calc\(21px \* var\(--ts\)\)/);
    expect(r).toMatch(/height:\s*calc\(15px \* var\(--ts\)\)/);
    expect(r).toMatch(/opacity:\s*1/);
    expect(r).toMatch(/animation:\s*none/);
    expect(r).toMatch(/font-size:\s*0/);
    expect(css).toMatch(/@media \(min-width: 560px\)\s*\{\s*\.empty-icon--tanuki\s*\{\s*--ts:\s*5;/);
  });
});

describe('the closed sign on the failure panels', () => {
  // One rule paints the sign on both panels.
  it('hangs the sign at 4x, never dimmed or floated', () => {
    const m = css.match(/\n\.empty-icon--sign,\s*\.table-error-icon--sign\s*\{([^}]*)\}/);
    expect(m).not.toBeNull();
    expect(m[1]).toMatch(/width:\s*100px/);
    expect(m[1]).toMatch(/height:\s*52px/);
    expect(m[1]).toMatch(/animation:\s*none/);
    expect(m[1]).toMatch(/opacity:\s*1/);
    expect(m[1]).toMatch(/font-size:\s*0/);
  });
});
