import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ALLEY_FILES } from './alleyFiles.js';

// alley.css animates the ramen-alley scene with no script. These pin what a
// visitor would notice breaking: a missing image, blurred pixels, motion for
// someone who asked for none, flicker faster than is safe, and a page that
// jumps or scrolls sideways.

const css = readFileSync(fileURLToPath(new URL('../styles/alley.css', import.meta.url)), 'utf8');
const rule = (selector) => {
  const m = css.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
  return m ? m[2] : '';
};

describe('alley.css', () => {
  it('uses every layer, and only layers that exist', () => {
    const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, ''));
    for (const u of urls) expect(u).toMatch(/^\/alley\/v2\/[a-z-]+\.png$/);
    expect([...new Set(urls.map((u) => u.replace('/alley/v2/', '')))].sort()).toEqual([...ALLEY_FILES].sort());
  });

  it('scales by whole numbers: 2, then 3 from 560px, then 4 from 760x860', () => {
    expect(rule('.alley')).toMatch(/--s:\s*2;/);
    expect(css).toMatch(/@media \(min-width: 560px\)\s*\{\s*\.alley\s*\{\s*--s:\s*3;/);
    // 4x only where the way out still fits above the fold: on a 1366x768
    // laptop the 4x page put the search box below it.
    expect(css).toMatch(/@media \(min-width: 760px\) and \(min-height: 860px\)\s*\{\s*\.alley\s*\{\s*--s:\s*4;/);
  });

  it('keeps every pixel square', () => {
    expect(css).toContain('image-rendering: pixelated');
  });

  it('holds its size and night colour while the images load', () => {
    const r = rule('.alley');
    expect(r).toMatch(/width:\s*calc\(160px \* var\(--s\)\)/);
    expect(r).toMatch(/height:\s*calc\(112px \* var\(--s\)\)/);
    expect(r).toMatch(/background-color:\s*#100f1e/);
  });

  it('is never squeezed: responsive.css caps every div at 100% on phones', () => {
    // A squeezed scene stretches 320px of art into less and blurs it.
    expect(rule('.alley')).toMatch(/max-width:\s*none/);
  });

  it('centres itself in any container at any scale, even one narrower than it', () => {
    // margin: auto collapses to 0 once the scene is wider than its box, which
    // left the 4x scene 16px off centre on desktop and the 2x scene stuck to
    // the left on 321-352px phones. Half the container minus half the scene
    // centres it either way, and bleeds it edge to edge on a 320px phone.
    expect(rule('.alley')).toMatch(/margin-inline:\s*calc\(50% - 80px \* var\(--s\)\)/);
    expect(rule('.alley')).not.toMatch(/margin:\s*0 auto/);
  });

  it('stops all motion for reduced motion', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.alley \*\s*\{\s*animation:\s*none/);
  });

  it.each([['lantern', '7.3s'], ['neon', '9.7s'], ['vend', '11.3s']])(
    'dips the %s once per %s cycle, never faster',
    (name, duration) => {
      const frames = css.match(new RegExp(`@keyframes alley-${name}\\s*\\{([^@]*?)\\}\\s*\\}`));
      expect(frames).not.toBeNull();
      expect(frames[1].match(/%/g)).toHaveLength(3);
      expect(rule(`.alley-${name}`)).toContain(`alley-${name} ${duration}`);
    },
  );
});
