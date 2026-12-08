import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NAV_PAGES, navMenuHTML } from '../navMenu.js';

// The header's "Guides" menu: one disclosure holding the three explainer
// pages. seoController renders it from navMenu.js; the homepage is static
// HTML, so this file holds index.html to the same markup.

vi.mock('../../server/config/supabaseClient.js', () => ({
  default: { from: () => { throw new Error('no database in tests'); } },
}));

// The Bedrock's reads run in parallel, and a database that throws at once
// leaves one rejection unheard; a real one fails asynchronously. Its page is
// rendered from an empty, degraded result instead, as degradedPages.test.js does.
vi.mock('../../server/services/gamesService.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getCatalogGrain: async () => ({ tiers: [], options: 0, games: 0, gamesWithOptions: null, links: 0, singletons: 0, degraded: true }),
}));

const root = (rel) => fileURLToPath(new URL(`../../../${rel}`, import.meta.url));
const read = (rel) => readFileSync(root(rel), 'utf8');
const count = (s, sub) => s.split(sub).length - 1;

async function render(controllerName) {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const controllers = await import('../../server/controllers/seoController.js');
  const res = { set: vi.fn().mockReturnThis(), type: vi.fn().mockReturnThis(), status: vi.fn().mockReturnThis(), send: vi.fn() };
  await controllers[controllerName]({ params: {}, query: {}, originalUrl: '/' }, res);
  return res.send.mock.calls[0][0];
}

describe('the pages it lists', () => {
  it('are the three explainers, in order, with their copy', () => {
    expect(NAV_PAGES.map(({ key, href, title, description }) => ({ key, href, title, description }))).toEqual([
      { key: 'guide', href: '/steam-launch-options', title: 'Steam Launch Options, Explained', description: 'What they are, how to set one, and %command% on Linux' },
      { key: 'catalog', href: '/catalog', title: 'The Bedrock', description: 'Every option we publish, by how many games it reaches' },
      { key: 'how-it-works', href: '/how-it-works', title: 'How it works', description: 'Where each option comes from, and how it is rated' },
    ]);
  });
});

describe('the menu', () => {
  it('is one closed disclosure named Guides, holding three links', () => {
    const html = navMenuHTML();
    expect(count(html, '<details class="nav-menu">')).toBe(1);
    expect(html).toMatch(/<summary class="nav-menu-button">Guides<svg/);
    expect(html.match(/<a href="[^"]+"/g)).toEqual(['<a href="/steam-launch-options"', '<a href="/catalog"', '<a href="/how-it-works"']);
    expect(html).not.toContain('aria-current');
    expect(html).not.toContain('You\'re here');
    expect(html).not.toMatch(/role="menu|<details[^>]* open/);
  });

  it('marks the page you are on, and only that one', () => {
    const html = navMenuHTML({ current: 'catalog' });
    expect(html.match(/<a [^>]*aria-current="page"[^>]*>/g)).toEqual(['<a href="/catalog" aria-current="page">']);
    expect(count(html, 'You\'re here')).toBe(1);
  });
});

describe('where it appears', () => {
  it('is in the homepage header, byte for byte, in place of the old link', () => {
    const html = read('src/client/index.html');
    expect(html).toContain(navMenuHTML());
    expect(html).not.toContain('app-nav-link');
  });

  it.each([
    ['howItWorksController', 'how-it-works'],
    ['catalogController', 'catalog'],
    ['guideController', 'guide'],
  ])('is in the %s header, marking its own page', async (controller, current) => {
    const page = await render(controller);
    expect(page).toContain(navMenuHTML({ current }));
    expect(count(page, '<details class="nav-menu">')).toBe(1);
    expect(page).not.toContain('seo-nav-link');
  });

  it('leaves no stylesheet naming the removed header links', () => {
    const dir = 'src/client/styles';
    for (const f of readdirSync(root(dir))) {
      const css = read(`${dir}/${f}`);
      expect(css.includes('app-nav-link') || css.includes('seo-nav-link'), f).toBe(false);
    }
  });

  // The homepage search sits at --z-sticky; the open panel must paint over it.
  it('sits above the search box', () => {
    const css = read('src/client/styles/nav-menu.css');
    const rule = css.slice(css.indexOf('.nav-menu {'), css.indexOf('}', css.indexOf('.nav-menu {')));
    expect(rule).toContain('z-index: var(--z-popover)');
    expect(read('src/client/styles/main.css')).toContain("@import 'nav-menu.css';");
  });

  // responsive.css caps every div at its parent's width on phones, and the
  // panel's parent is the 85px button: from 481px to 768px it was 85px wide.
  it('is not capped at the width of its button', () => {
    const css = read('src/client/styles/nav-menu.css');
    const at = css.indexOf('.nav-panel {');
    expect(css.slice(at, css.indexOf('}', at))).toContain('max-width: none');
  });
});

// Escape, an outside click and focus moving away close it. The menu works
// without that script, so a page that misses it is quietly worse, not broken:
// this is the only place that notices.
describe('its closing script', () => {
  const TAG = '<script src="/nav-menu.js" defer></script>';

  it('exists, and the homepage loads it', () => {
    expect(existsSync(root('src/client/public/nav-menu.js'))).toBe(true);
    expect(read('src/client/index.html')).toContain(TAG);
  });

  it.each(['howItWorksController', 'catalogController', 'guideController'])('is loaded by the %s page', async (controller) => {
    expect(await render(controller)).toContain(TAG);
  });

  it('is loaded by every server page template that has the header', () => {
    const src = read('src/server/controllers/seoController.js');
    expect(count(src, TAG)).toBe(count(src, '${seoHeader('));
  });
});
