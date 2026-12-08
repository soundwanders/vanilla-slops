import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LOGO_SRC, LOGO_SRCSET, LOGO_EXACT, ICON_LINKS, logoHTML } from '../brand.js';

// One list of logo images and icon links. seoController renders from it; the
// homepage is static HTML, so this file holds index.html to the same list.

vi.mock('../../server/config/supabaseClient.js', () => ({
  default: { from: () => { throw new Error('no database in tests'); } },
}));

const root = (rel) => fileURLToPath(new URL(`../../../${rel}`, import.meta.url));
const read = (rel) => readFileSync(root(rel), 'utf8');
const PUBLIC = 'src/client/public';

const pngWidth = (url) => readFileSync(root(PUBLIC + url)).readUInt32BE(16);
const srcsetEntries = () => LOGO_SRCSET.split(', ').map((e) => {
  const [url, density] = e.split(' ');
  return { url, density: Number.parseFloat(density) };
});
const iconTags = (html) => (html.match(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g) || []).map((t) => t.trim());
const hrefs = (tags) => tags.map((t) => t.match(/href="([^"]+)"/)[1]);

describe('the brand list', () => {
  it('names files that exist', () => {
    const urls = [LOGO_SRC, ...srcsetEntries().map((e) => e.url), ...LOGO_EXACT.map((e) => e.src), ...hrefs(ICON_LINKS)];
    for (const url of urls) expect(existsSync(root(PUBLIC + url)), url).toBe(true);
  });

  // The browser takes the first candidate at or above the screen's density and
  // shrinks it. A whole multiple of 32 shrinks without losing a row; a 40 shown
  // at 110% zoom (35px) lost a fifth of them.
  it('offers the browser only whole multiples of the drawing', () => {
    expect(srcsetEntries()).toEqual([
      { url: '/brand/v1/cook-32.png', density: 1 },
      { url: '/brand/v1/cook-64.png', density: 2 },
      { url: '/brand/v1/cook-96.png', density: 3 },
    ]);
    for (const { url, density } of srcsetEntries()) expect(pngWidth(url), url).toBe(32 * density);
  });

  // A density of exactly 1.25 or 1.5 gets an image drawn at exactly its size,
  // and only that density does: 1.1 or 1.375 must fall through to the srcset.
  it('gives a 1.25x or 1.5x screen its own image, and no other screen', () => {
    expect(LOGO_EXACT.map((e) => [e.density, e.src])).toEqual([
      [1.25, '/brand/v1/cook-40.png'], [1.5, '/brand/v1/cook-48.png'],
    ]);
    for (const { density, src } of LOGO_EXACT) expect(pngWidth(src), src).toBe(32 * density);
    const html = logoHTML({ alt: 'x' });
    expect(html).toContain('<source media="(min-resolution: 1.249dppx) and (max-resolution: 1.251dppx)" srcset="/brand/v1/cook-40.png 1.25x" />');
    expect(html).toContain('<source media="(min-resolution: 1.499dppx) and (max-resolution: 1.501dppx)" srcset="/brand/v1/cook-48.png 1.5x" />');
  });

  it('renders one picture, its image laid out at 32', () => {
    expect(logoHTML({ alt: 'Vanilla Slops', className: 'app-logo' })).toBe(
      '<picture>'
      + '<source media="(min-resolution: 1.249dppx) and (max-resolution: 1.251dppx)" srcset="/brand/v1/cook-40.png 1.25x" />'
      + '<source media="(min-resolution: 1.499dppx) and (max-resolution: 1.501dppx)" srcset="/brand/v1/cook-48.png 1.5x" />'
      + `<img src="${LOGO_SRC}" srcset="${LOGO_SRCSET}" alt="Vanilla Slops" class="app-logo" width="32" height="32" decoding="async" />`
      + '</picture>',
    );
    expect(logoHTML({ alt: '' })).toContain(`<img src="${LOGO_SRC}" srcset="${LOGO_SRCSET}" alt="" width="32" height="32" decoding="async" />`);
  });
});

describe('the homepage', () => {
  const html = read('src/client/index.html');

  it('shows the cook from the brand list', () => {
    expect(html).toContain(logoHTML({ alt: 'Vanilla Slops', className: 'app-logo' }));
    expect(html).not.toMatch(/<link rel="preload"[^>]*as="image"/);
  });

  it('carries the brand list\'s icon links', () => {
    expect(iconTags(html)).toEqual(ICON_LINKS);
  });
});

describe('the server-rendered pages', () => {
  it('show the cook and carry the same icon links', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { howItWorksController } = await import('../../server/controllers/seoController.js');
    const res = { set: vi.fn().mockReturnThis(), type: vi.fn().mockReturnThis(), send: vi.fn() };
    await howItWorksController({}, res);
    const page = res.send.mock.calls[0][0];
    expect(page).toContain(logoHTML({ alt: '' }));
    expect(iconTags(page)).toEqual(ICON_LINKS);
  });
});

describe('the old logo files', () => {
  it.each(['src/client/index.html', 'src/server/controllers/seoController.js',
    'src/client/public/site.webmanifest', 'src/client/public/404.html', 'README.md'])('are not named in %s', (file) => {
    const text = read(file);
    for (const old of ['slops-logo.', 'favicon-16x16', 'favicon-32x32', 'android-chrome']) {
      expect(text.includes(old), old).toBe(false);
    }
  });
});

describe('the logo rules', () => {
  // A smoothed or rounded logo blurs the pixels or shaves the outline off.
  it.each([['src/client/styles/layout.css', '.app-logo'], ['src/client/styles/seo.css', '.seo-home img']])(
    '%s %s keeps the pixels',
    (file, selector) => {
      const css = read(file);
      const at = css.indexOf(`${selector} {`);
      expect(at, `${selector} rule`).toBeGreaterThan(-1);
      const rule = css.slice(at, css.indexOf('}', at));
      expect(rule).toContain('image-rendering: pixelated');
      expect(rule).toContain('width: 32px');
      expect(rule).toContain('height: 32px');
      expect(rule).not.toContain('border-radius');
    },
  );
});

// How it works signs off with the cook, not an emoji. Pixel art moves only in
// whole pixels and never rotates: an eased or tilted cook is a blurred one.
describe('the sign-off on How it works', () => {
  it('is the cook, drawn like the logo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { howItWorksController } = await import('../../server/controllers/seoController.js');
    const res = { set: vi.fn().mockReturnThis(), type: vi.fn().mockReturnThis(), send: vi.fn() };
    await howItWorksController({}, res);
    const page = res.send.mock.calls[0][0];
    expect(page).not.toContain('🐸');
    expect(page).toContain(`<span class="hiw-frog" aria-hidden="true">${logoHTML({ alt: '' })}</span>`);
  });

  it('moves in whole pixels and never turns', () => {
    const css = read('src/client/styles/seo.css');
    const at = css.indexOf('.hiw-frog');
    const block = css.slice(at, css.indexOf('.seo-footer-cta', at));
    expect(block).toContain('image-rendering: pixelated');
    // A transform is resampled, and so is any offset that is not a whole
    // number of device pixels: an idle 2px bob is 2.5 at 1.25x and blurred
    // him (measured). He stands still and hops 4px, which is whole at 1, 1.25,
    // 1.5, 1.75, 2 and 3.
    expect(block).not.toMatch(/rotate|transform|transition|@keyframes|animation:/);
    expect(block).toMatch(/\.hiw-signoff:hover \.hiw-frog \{\s*top: -4px;/);
  });
});
