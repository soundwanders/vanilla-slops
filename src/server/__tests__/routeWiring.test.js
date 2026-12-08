import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

/**
 * A server-rendered route has to be declared in four places, and three of them
 * are silent when they are wrong:
 *
 *   app.js          the route itself
 *   vercel.json     a rewrite to the serverless function, AND an exclusion from
 *                   the edge security-header block — Express sets its own via
 *                   helmet, and a route matched by both ends up with two
 *                   Content-Security-Policy headers, which browsers intersect
 *                   into something stricter than either was meant to be
 *   vite.config.js  the dev proxy — miss it and the route renders the SPA
 *                   locally while working in production, or the reverse
 *   sitemap         or the page exists and nothing links search engines to it
 *
 * CLAUDE.md warns that vercel.json and vite.config.js "describe the same routes,
 * and dev silently diverges from prod when they drift". This is that warning
 * made executable.
 */
const SERVER_ROUTES = ['/how-it-works', '/catalog', '/steam-launch-options'];

describe('server-rendered route wiring', () => {
  const app = read('src/server/app.js');
  const vercel = JSON.parse(read('vercel.json'));
  const vite = read('vite.config.js');
  const seo = read('src/server/controllers/seoController.js');

  it.each(SERVER_ROUTES)('%s is registered in app.js', (route) => {
    expect(app).toContain(`app.get('${route}'`);
  });

  it.each(SERVER_ROUTES)('%s rewrites to the serverless function on Vercel', (route) => {
    const hit = vercel.rewrites.find((r) => r.source === route);
    expect(hit, `no vercel rewrite for ${route}`).toBeTruthy();
    expect(hit.destination).toBe('/api/index.js');
  });

  it.each(SERVER_ROUTES)('%s is excluded from the edge security headers', (route) => {
    // Express already sends CSP, HSTS, X-Frame-Options and the rest through
    // helmet. A route that also matches this block receives both, and two CSP
    // headers are intersected rather than replaced.
    const block = vercel.headers.find((h) => h.source.includes('(?!'));
    expect(block, 'no negative-lookahead header block found').toBeTruthy();
    expect(block.source).toContain(route.replace(/^\//, ''));
  });

  it.each(['/api/', '/game/', '/engine/'])('the %s rewrite parameter is the one clientQuery.js ignores', (prefix) => {
    // Vercel puts the rewrite's named parameter into the query. clientQuery.js
    // ignores it by name, to tell a bare /api/games (the keepalive, short
    // cache) from a visitor's, and a page URL with a query (redirected) from
    // one without. Rename one without the other and the keepalive gets a
    // day-long cache, and every page request redirects to itself.
    const hit = vercel.rewrites.find((r) => r.source.startsWith(`${prefix}:`));
    const param = hit?.source.match(/^\/\w+\/:(\w+)\*$/)?.[1];
    expect(param, `unexpected ${prefix} rewrite source: ${hit?.source}`).toBeTruthy();
    expect(read('src/server/utils/clientQuery.js')).toContain(`export const REWRITE_PARAM = '${param}';`);
  });

  it('runs the function beside the database', () => {
    // Supabase is in AWS us-west-2 (Oregon), and pdx1 is Vercel's region on
    // the same AWS region. Without this the function runs in iad1 (Virginia),
    // Vercel's default, and every database round trip crosses the country:
    // ~65-70 ms each, and an uncached game page makes about four in a row.
    // Hobby allows exactly one region, so this must stay a single entry.
    expect(vercel.regions).toEqual(['pdx1']);
  });

  it('health.yml sends the monitor key the firewall bypass checks for', () => {
    // The `monitors-bypass` firewall rule lets /api/games past Bot Protection
    // only when this header carries the secret. It used to trust the user
    // agent, which anyone can send. Without the header the check is
    // challenged with a 429 and reports the site as down.
    const health = read('.github/workflows/health.yml');
    expect(health).toContain('MONITOR_KEY: ${{ secrets.MONITOR_KEY }}');
    expect(health).toContain('-H "x-monitor-key: $MONITOR_KEY"');
    expect(health).toMatch(/if \[ -z "\$MONITOR_KEY" \]; then/);
  });

  it('is only safe to exclude them because helmet is mounted app-wide', () => {
    // If helmet ever stops covering these routes, the exclusion above silently
    // turns into "no security headers at all" rather than "no duplicates".
    expect(app).toContain('helmet');
    expect(app).toMatch(/app\.use\(\s*helmet\(/);
  });

  it.each(SERVER_ROUTES)('%s is proxied to Express in dev', (route) => {
    expect(vite, `vite.config.js does not proxy ${route}`).toContain(`'${route}':`);
  });

  it.each(SERVER_ROUTES)('%s appears in the sitemap', (route) => {
    expect(seo).toContain(`\${SITE_URL}${route}</loc>`);
  });

  // /engine/:slug is a prefix route, wired the way /game is: a `:path*`
  // rewrite, a `^/engine/` proxy, and an exclusion ending in a slash.
  it('/engine/:slug is registered, rewritten, excluded and proxied', () => {
    expect(app).toContain(`app.get('/engine/:slug'`);
    const hit = vercel.rewrites.find((r) => r.source === '/engine/:path*');
    expect(hit, 'no vercel rewrite for /engine/:path*').toBeTruthy();
    expect(hit.destination).toBe('/api/index.js');
    const block = vercel.headers.find((h) => h.source.includes('(?!'));
    expect(block.source).toContain('|engine(?:$|/)|');
    expect(vite).toContain(`'^/engine/':`);
  });

  it('/engine/:slug pages appear in the sitemap', () => {
    expect(seo).toContain('`${SITE_URL}/engine/${h.slug}`');
  });

  it('no page redirect carries the rewrite parameter', () => {
    // The engine rewrite injects `path` exactly as the game one does, and it
    // leaked into a public URL on 2026-09-27. Every page redirect sends a bare
    // path, so it never can.
    expect(seo).toContain('res.redirect(301, `/engine/${hub.slug}`)');
    expect(seo).toContain('res.redirect(301, `/game/${appId}/${canonicalSlug}`)');
    expect(seo).toContain('res.redirect(301, `/game/${game.duplicate_of}`)');
    // The one redirect built from the request URL keeps only its path.
    expect(seo).not.toMatch(/res\.redirect\(301,[^)]*originalUrl(?!\.split\('\?'\)\[0\])/);
  });

  it('proxies in dev exactly what it rewrites in prod', () => {
    // Both lists also carry /api and /game, which are matched by prefix rather
    // than exactly; this asserts the page routes specifically.
    const rewritten = vercel.rewrites
      .map((r) => r.source)
      .filter((s) => SERVER_ROUTES.includes(s));
    expect(rewritten.sort()).toEqual([...SERVER_ROUTES].sort());
  });
});

/**
 * Every response needs its security headers from exactly one place. A path the
 * edge serves itself (a static file, or the static 404 page) gets them from
 * vercel.json's header block; a path rewritten to the function gets them from
 * helmet. A path in both gets two CSPs, which browsers intersect; a path in
 * neither gets none. The exclusions were unanchored until 1.7.11: `health` also
 * excluded /healthz, which the edge served with no CSP or HSTS, and `game/`
 * did not exclude /game, which the function served with two.
 *
 * Vercel's matcher is not available here, so the sources are translated for
 * the forms this file uses: a `/:name*` tail, a `(regex)` group, or a literal.
 */
describe('security headers come from exactly one place', () => {
  const vercel = JSON.parse(read('vercel.json'));
  const toRegex = (source) => new RegExp(`^${source.includes('(')
    ? source // already a regex group
    : source.replace(/[.]/g, '\\.').replace(/\/:\w+\*$/, '(?:/.*)?')}$`);
  const rewrites = vercel.rewrites.map((r) => toRegex(r.source));
  const headerBlock = new RegExp(`^${vercel.headers.find((h) => h.source.includes('(?!')).source}$`);

  it.each([
    '/', '/nope', '/favicon.ico', '/catalog-grain.js', '/assets/index-abc.js', '/fonts/a.woff2', '/alley/v2/base.png', '/brand/v1/cook-32.png',
    '/api', '/api/games', '/api/games/440/launch-options', '/apiary', '/api-docs', '/api.txt', '/apix/y',
    '/game', '/game/440', '/game/440/team-fortress-2/extra', '/gameplay',
    '/engine', '/engine/source-engine', '/enginex',
    '/catalog', '/catalog/x', '/catalogue', '/health', '/health/x', '/healthz',
    '/how-it-works', '/how-it-worksx', '/steam-launch-options', '/steam-launch-optionsx',
    '/sitemap.xml', '/sitemap.xml.gz',
  ])('%s', (p) => {
    const toFunction = rewrites.some((re) => re.test(p));
    const edgeHeaders = headerBlock.test(p);
    expect({ toFunction, edgeHeaders }).toEqual({ toFunction, edgeHeaders: !toFunction });
  });
});

/**
 * The alley scene's layers are cached for a year as immutable, like /fonts/ and
 * /assets/. That is safe only because a changed scene ships in a new version
 * folder (/alley/v2/), never over the old files. The rule carries nothing but
 * Cache-Control: a CSP here would be a second one on top of the static block's.
 */
describe('the alley scene\'s images', () => {
  it('are cached for a year, and get no headers but that', () => {
    const vercel = JSON.parse(read('vercel.json'));
    const rule = vercel.headers.find((h) => h.source === '/alley/(.*)');
    expect(rule).toBeTruthy();
    expect(rule.headers).toEqual([{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]);
  });
});

/**
 * The logo and icons follow the same rule: a redrawn cook ships in /brand/v2/.
 */
describe('the logo and icons', () => {
  it('are cached for a year, and get no headers but that', () => {
    const vercel = JSON.parse(read('vercel.json'));
    const rule = vercel.headers.find((h) => h.source === '/brand/(.*)');
    expect(rule).toBeTruthy();
    expect(rule.headers).toEqual([{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]);
  });
});
