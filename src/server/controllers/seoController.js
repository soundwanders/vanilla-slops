/**
 * @fileoverview SEO controllers — server-rendered game landing pages, engine
 * hubs, the launch-options guide, sitemap, and robots. These make the catalog
 * crawlable: each game gets a real HTML page at /game/:appid/:slug with unique
 * meta tags and JSON-LD, each engine with documented flags gets one at
 * /engine/:slug, and the sitemap lists them all. No client JS on these pages
 * (CSP-safe, fully static content).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { fetchGameRow, fetchLaunchOptionsForGame, fetchRelatedGames, getGamesForSitemap, getCatalogStats, getCatalogGrain, getEngineHubIndex, getGuideData } from '../services/gamesService.js';
import { hasStrayQuery } from '../utils/clientQuery.js';
import { canonicalAppId } from '../utils/appId.js';
import { slugify } from '../../shared/slugify.js';
import { logoHTML, ICON_LINKS } from '../../shared/brand.js';
import { navMenuHTML } from '../../shared/navMenu.js';
import { engineSlug, resolveHub, gameHasEngineHub } from '../utils/engineHubs.js';
import { jsonLdScript } from '../utils/jsonLdScript.js';
import { renderOptionList, renderOptionsHead, formatAddedDate, humanizeSource, pasteableCommand } from '../../shared/optionRow.js';
import { safeHttpUrl } from '../../shared/safeUrl.js';
import { tintCommandHTML } from '../../shared/commandTokens.js';
import { reportError } from '../instrument.js';
import { DEAD_ENDS, deadEndBodyHTML } from '../utils/deadEnds.js';

// Edge-cached for a day, then served stale for up to a week while one request
// refreshes it: the content moves only when the scraper runs. It was six hours
// until 2026-11-13, when crawlers walking the catalogue days apart turned out
// to be most of the function's traffic and almost never met a cached copy. A
// deployment starts a new cache, so a release is never held back by this.
const LONG_CACHE = 'public, max-age=1800, s-maxage=86400, stale-while-revalidate=604800';

// A game or engine the catalogue does not hold. Held at the edge for an hour,
// not a day, because a scrape can add it; never in the browser. It used to be
// held nowhere, so any random App ID reached the database every time.
const MISSING_CACHE = 'public, max-age=0, s-maxage=3600';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = (process.env.DOMAIN_URL || 'https://launchoptions.dev').replace(/\/$/, '');
const DIST_INDEX = path.resolve(__dirname, '../../client/dist/index.html');

// Resolve the hashed CSS bundle once (from the built index.html) so game pages
// reuse the site's styles. Degrades gracefully to unstyled-but-crawlable if the
// build isn't present (e.g. dev before `npm run build`).
let _cssHref = null;
function getCssHref() {
  if (_cssHref !== null) return _cssHref;
  try {
    const html = fs.readFileSync(DIST_INDEX, 'utf8');
    const m = html.match(/href="([^"]+\.css)"/i);
    _cssHref = m ? m[1] : '';
  } catch {
    _cssHref = '';
  }
  return _cssHref;
}

// Every server-rendered page sets commands or inline code in the mono, so both
// faces are preloaded; the homepage preloads only the text face (see
// index.html), because it shows no command until a row is opened. The
// filenames must match fonts.css exactly, or the preload fetches a second
// copy the stylesheet never uses — fonts.test.js checks both.
const FONT_PRELOADS = [
  '/fonts/atkinson-hyperlegible-next-v7-latin.woff2',
  '/fonts/atkinson-hyperlegible-mono-v8-latin.woff2',
].map((href) => `  <link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`).join('\n');

// The favicon and home-screen icons, the same list the homepage carries.
const ICON_LINK_TAGS = ICON_LINKS.map((tag) => `  ${tag}`).join('\n');

// The header's logo: decorative there, since the link names the site.
const LOGO_HTML = logoHTML({ alt: '' });

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function xmlEscape(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(s, n) {
  const str = String(s || '').trim();
  return str.length <= n ? str : str.slice(0, n - 1).trimEnd() + '…';
}

// Prefilled GitHub "new issue" URL for launch-option suggestions — a contribution
// path that needs no write API on our side.
const REPO_URL = 'https://github.com/soundwanders/vanilla-slops';
function suggestIssueUrl() {
  const params = new URLSearchParams({
    title: 'Launch option suggestion',
    labels: 'option-suggestion',
    body: [
      '**Game:**',
      '',
      '**Launch option(s):**',
      '```',
      '-your_option_here',
      '```',
      '',
      '**What it does / effect:**',
      '',
      '**Where you found it (source, if any):**',
      ''
    ].join('\n')
  });
  return `${REPO_URL}/issues/new?${params.toString()}`;
}

// The ODbL asks that the ProtonDB-derived data be offered on request (rev 23
// §9g). slop-scraper produces the file; a request only has to reach us, and
// this is the one public channel the site already has.
function dataRequestIssueUrl() {
  const params = new URLSearchParams({
    title: 'Request: ProtonDB-derived data (ODbL)',
    body: 'I would like a copy of the launch-option data derived from ProtonDB, under the Open Database License.\n',
  });
  return `${REPO_URL}/issues/new?${params.toString()}`;
}

/**
 * Shared header for server-rendered pages: logo, "Search all games" CTA, the
 * Guides menu (shared/navMenu.js) and the theme toggle. Pass the page's key as
 * current ('guide', 'catalog' or 'how-it-works') to mark it in the menu.
 * @param {{current?: 'guide' | 'catalog' | 'how-it-works'}} [opts]
 */
function seoHeader({ current } = {}) {
  return `  <header class="seo-header">
    <a href="/" class="seo-home" aria-label="Vanilla Slops home">
      ${LOGO_HTML}
      <span>Vanilla Slops</span>
    </a>
    <a href="/" class="seo-cta">Search all games →</a>
    ${navMenuHTML({ current })}
    <button id="theme-toggle" aria-label="Toggle between dark and light theme" aria-pressed="false">
      <svg class="theme-icon icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
      <svg class="theme-icon icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="6.34" y1="17.66" x2="4.93" y2="19.07"/><line x1="19.07" y1="4.93" x2="17.66" y2="6.34"/></svg>
      <span class="sr-only">Toggle Theme</span>
    </button>
  </header>`;
}

/**
 * The attribution ProtonDB's licence requires wherever data derived from its
 * reports is shown (ODbL 1.0 §4.3), in the licence's own suggested wording.
 * The licence ends automatically if the notice is missing (§9.1), so it sits
 * in the footer of every page, and index.html carries the same line.
 * footerNotice.test.js fails if either copy goes. slop-scraper rev 23 §9g.
 */
export const PROTONDB_NOTICE_HTML = 'Contains information from '
  + '<a href="https://www.protondb.com" target="_blank" rel="noopener noreferrer" class="footer-link">ProtonDB</a>, '
  + 'which is made available here under the '
  + '<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer" class="footer-link">Open Database License (ODbL)</a>.';

/**
 * Shared footer for server-rendered pages.
 *
 * This lived in two hand-maintained copies that had already drifted: one read
 * "Community-verified", the other "Community-sourced", and only one carried the
 * How-it-works link. A third copy for /catalog would have made the drift a
 * habit. `current` suppresses a page's link to itself (the header's Guides
 * menu marks it instead).
 *
 * The tagline settles on "sourced" because that is the claim the project can
 * defend: the `verified` column is retired, and what every published option
 * actually carries is provenance rather than a verdict.
 *
 * @param {{current?: string}} [opts]
 */
function seoFooter({ current } = {}) {
  const links = [
    current === 'guide' ? '' : '<a href="/steam-launch-options" class="footer-link">Steam Launch Options, Explained</a>',
    current === 'how-it-works' ? '' : '<a href="/how-it-works" class="footer-link">How Vanilla Slops Works</a>',
    current === 'catalog' ? '' : '<a href="/catalog" class="footer-link">The Bedrock</a>',
  ].filter(Boolean).map((l) => `      ${l}`).join('\n');

  return `  <footer class="seo-foot">
    <p class="footer-name">
      <a href="/" class="footer-link">Vanilla Slops</a>
      <span class="footer-sep" aria-hidden="true">&middot;</span>
      <a href="https://github.com/soundwanders/vanilla-slops"
         target="_blank" rel="noopener noreferrer" class="footer-link footer-icon-link" aria-label="GitHub">
        <svg viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
      </a>
    </p>
    <nav class="footer-nav" aria-label="Footer">
${links}
    </nav>
    <p class="footer-line footer-tagline">Community-sourced Steam launch options</p>
    <p class="footer-line footer-legal">Not affiliated with Valve Corporation</p>
    <p class="footer-line footer-notice">${PROTONDB_NOTICE_HTML}</p>
  </footer>`;
}

/**
 * Server-rendered pages take no query string, so one is redirected away
 * before anything is read.
 *
 * Vercel's edge keys its cache on the full URL, so `/game/440/slug?r=1`,
 * `?r=2` and so on were each a full render: a function call and four or five
 * queries apiece, on routes the `/api/` rate limit does not cover. The 301 is
 * cached, costs no query, and the page behind it is the one already cached.
 * Before 1.7.14 the game-page redirects carried a query through (4b216e1);
 * `utm_` tags and the like are now dropped instead.
 */
export function pageQueryRedirect(req, res, next) {
  const rewritten = /^\/(game|engine)(\/|$)/.test(req.path);
  if (!hasStrayQuery(req.originalUrl, { rewritten })) return next();
  res.set('Cache-Control', process.env.NODE_ENV === 'production' ? LONG_CACHE : 'no-store');
  return res.redirect(301, req.originalUrl.split('?')[0]);
}

/**
 * GET /game/:appid/:slug? — server-rendered game landing page.
 */
export async function gamePageController(req, res) {
  const production = process.env.NODE_ENV === 'production';

  // An App ID written any other way (`440abc`, `0440`) is never a page, and
  // every spelling is its own cache entry, so it is answered without a read
  // and held like any page.
  const appId = canonicalAppId(req.params.appid);
  if (appId === null) {
    res.set('Cache-Control', production ? LONG_CACHE : 'no-store');
    return res.status(404).type('html').send(render404());
  }

  // The row alone first: both redirects below are decided on it, so a slug
  // variant costs one query instead of also paying for the options.
  let game;
  try {
    game = await fetchGameRow(appId);
  } catch (err) {
    if (err?.code === 'GAME_NOT_FOUND') {
      res.set('Cache-Control', production ? MISSING_CACHE : 'no-store');
      return res.status(404).type('html').send(render404());
    }
    // Every failure used to be answered 404, so while the database stalled,
    // crawlers were told that real game pages were gone (2026-11-13).
    reportError(err, { tags: { route: 'GET /game/:appid' } });
    return sendUnavailable(res);
  }

  // Steam publishes some products under two App IDs (Condition Zero is 80 and
  // 100). `duplicate_of` names the surviving row, and public_games hides the
  // other — but this page still reads the table, precisely so a link to the
  // hidden ID can be honoured instead of 404ing. Send it to the canonical game,
  // which is the same "one URL per game" rule the slug redirect below applies;
  // the slug-less target picks up its own 301 from that rule. Both redirects
  // are edge-cached, so a repeat costs no function call, and both send a bare
  // path: Vercel's rewrite writes `path=` into the query, and forwarding the
  // query put `?path=440` into public URLs on 2026-09-27. A visitor's own
  // query never gets this far (pageQueryRedirect).
  if (game.duplicate_of) {
    res.set('Cache-Control', production ? LONG_CACHE : 'no-store');
    return res.redirect(301, `/game/${game.duplicate_of}`);
  }

  // Redirect to the canonical slug if it's missing or wrong (one URL per game)
  const canonicalSlug = slugify(game.title);
  if (req.params.slug !== canonicalSlug) {
    res.set('Cache-Control', production ? LONG_CACHE : 'no-store');
    return res.redirect(301, `/game/${appId}/${canonicalSlug}`);
  }

  // The options and the related list in one round instead of two. The related
  // list never takes the page down with it: it returns [] on failure and the
  // section simply doesn't render. A failed options read is a 503, uncached.
  let launchOptions;
  let related;
  try {
    [launchOptions, related] = await Promise.all([
      fetchLaunchOptionsForGame(appId),
      fetchRelatedGames(game),
    ]);
  } catch (err) {
    reportError(err, { tags: { route: 'GET /game/:appid' } });
    return sendUnavailable(res);
  }

  // Never cached in dev, for the reason howItWorksController gives.
  res.set('Cache-Control', production ? LONG_CACHE : 'no-store');
  res.type('html').send(renderGamePage({ ...game, launchOptions }, canonicalSlug, related));
}

function renderGamePage(game, slug, related = []) {
  const title = game.title || 'Unknown Game';
  const developer = game.developer || '';
  const publisher = game.publisher || '';
  const releaseDate = game.release_date || '';
  // Prefer the exact engine version (engine_detail, e.g. "id Tech 3") for
  // display, falling back to the family (game.engine, e.g. "id Tech"). Both skip
  // the "Unknown" placeholder — absence of data isn't worth a meta row.
  const engineFamily = game.engine && game.engine !== 'Unknown' ? game.engine : '';
  const engineDetail = game.engine_detail && game.engine_detail !== 'Unknown' ? game.engine_detail : '';
  const engine = engineDetail || engineFamily;
  const options = Array.isArray(game.launchOptions) ? game.launchOptions : [];
  const canonical = `${SITE_URL}/game/${game.app_id}/${slug}`;
  const steamImage = `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.app_id}/header.jpg`;
  // The engine family's hub, when it has one. The link text stays the precise
  // version shown in the meta row ("Unreal Engine 4"); the hub is the family.
  const hubPath = gameHasEngineHub(game, options) ? `/engine/${engineSlug(game.engine)}` : '';

  const pageTitle = `${title} Launch Options`;
  const metaDesc = truncate(
    `${options.length} sourced Steam launch option${options.length === 1 ? '' : 's'} for ${title}` +
    `${developer ? ` by ${developer}` : ''} — performance tweaks, graphics fixes, and more.`,
    160
  );
  const css = getCssHref();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: title,
    url: canonical,
    gamePlatform: 'PC (Steam)',
    ...(developer ? { author: { '@type': 'Organization', name: developer } } : {}),
    ...(publisher ? { publisher: { '@type': 'Organization', name: publisher } } : {}),
  };
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Vanilla Slops', item: SITE_URL },
      ...(hubPath ? [{ '@type': 'ListItem', position: 2, name: game.engine, item: `${SITE_URL}${hubPath}` }] : []),
      { '@type': 'ListItem', position: hubPath ? 3 : 2, name: title, item: canonical },
    ],
  };

  const engineHtml = hubPath
    ? `<a href="${hubPath}">${escapeHtml(engine)}</a>`
    : escapeHtml(engine);
  const metaRows = [
    developer && `<div class="game-meta-row"><dt>Developer</dt><dd>${escapeHtml(developer)}</dd></div>`,
    publisher && `<div class="game-meta-row"><dt>Publisher</dt><dd>${escapeHtml(publisher)}</dd></div>`,
    releaseDate && `<div class="game-meta-row"><dt>Released</dt><dd>${escapeHtml(releaseDate)}</dd></div>`,
    engine && `<div class="game-meta-row"><dt>Engine</dt><dd>${engineHtml}</dd></div>`,
  ].filter(Boolean).join('\n');
  // The side column is about a third of the page. A value longer than this
  // (Assassin's Creed Syndicate credits 150 characters of studios) would stand
  // in it as a tall column of one-word lines, so those pages keep the details
  // stacked under the banner, as on a phone.
  const META_SIDE_MAX = 48;
  const heroClass = metaRows && [developer, publisher, releaseDate, engine].every((v) => v.length <= META_SIDE_MAX)
    ? 'game-hero game-hero--side'
    : 'game-hero';

  // The filter renders hidden: game-copy.js reveals it, so a page without
  // script never shows a box that does nothing.
  const optionsHtml = options.length
    ? `${renderOptionsHead(options, { escapeHtml, filterHidden: true })}
      ${renderOptionList(options, { escapeHtml, idPrefix: 'opt' })}
      <p class="option-filter-empty" hidden>No options match that filter.</p>`
    : `<p class="seo-empty">No launch options for ${escapeHtml(title)} yet.</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f0ebe1" />
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0d1017" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <link rel="canonical" href="${canonical}" />
${options.length === 0 ? `  <!-- A game with no documented options is usually correct rather than a
       failure, and the page stays useful to a person who searched for the
       title. But it is ~106 words with nothing specific to say, and there are
       enough of them to affect how the whole domain is assessed.
       getGamesForSitemap already leaves these out; a sitemap omission is only a
       hint, so state it directly. The follow half keeps link equity flowing on
       to the related games below. -->
  <meta name="robots" content="noindex, follow" />
` : ''}  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${steamImage}" />
  <meta property="og:site_name" content="Vanilla Slops" />
  <link rel="preconnect" href="https://cdn.cloudflare.steamstatic.com" crossorigin />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <meta name="twitter:image" content="${steamImage}" />
  <script type="application/ld+json">${jsonLdScript(jsonLd)}</script>
  <script type="application/ld+json">${jsonLdScript(breadcrumb)}</script>
  ${css ? `<link rel="stylesheet" href="${css}" />` : ''}
  <script src="/game-theme.js"></script>
  <script src="/nav-menu.js" defer></script>
  <script src="/game-copy.js" defer></script>
${FONT_PRELOADS}
${ICON_LINK_TAGS}
</head>
<body class="seo-page">
${seoHeader()}

  <main class="seo-main">
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a> <span aria-hidden="true">/</span> ${hubPath ? `<a href="${hubPath}">${escapeHtml(game.engine)}</a> <span aria-hidden="true">/</span> ` : ''}<span>${escapeHtml(title)}</span>
    </nav>

    <!-- The banner and the details share the header row: the banner alone
         left about 40% of the column empty beside it. Below 860px they stack. -->
    <div class="${heroClass}">
      <div class="seo-art" style="background-image:url('${steamImage}')" role="img" aria-label="${escapeHtml(title)} header art"></div>
      ${metaRows ? `<dl class="game-meta">\n${metaRows}\n      </dl>` : ''}
    </div>

    <span class="seo-eyebrow">Launch Options</span>
    <h1 class="seo-title">${escapeHtml(title)}</h1>
    <p class="seo-subtitle">
      ${options.length} sourced launch option${options.length === 1 ? '' : 's'}
      for <a href="https://store.steampowered.com/app/${game.app_id}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)} on Steam ↗</a>.
    </p>

    <section class="game-options" aria-label="Launch options">
      ${optionsHtml}
    </section>

    <!-- Related games follows the options on every page, so on a game with
         none it sits directly under the notice, and on a game with options it
         comes before the how-to rather than after it. -->
    ${renderRelatedGames(related)}

    ${options.length ? HOW_TO_APPLY_HTML : ''}

    <p class="seo-footer-cta">
      <a href="/" class="seo-cta">Browse ${escapeHtml(title)} and thousands more on Vanilla Slops →</a>
    </p>
  </main>

${seoFooter({ current: 'game' })}
</body>
</html>`;
}

// Internal links between game pages. Without them every game page is a leaf
// reachable only from the sitemap: no link equity moves between them, and a
// reader who wants the next game has to go back to the index and search again.
// The count and the reason are shown so the link says what it leads to rather
// than asking for a blind click.
function renderRelatedGames(related) {
  if (!Array.isArray(related) || related.length === 0) return '';

  const items = related.map((g) => {
    // Never total_options_count: it counts links the view hides, so a card
    // would promise options the page it links to cannot show (rev 14 §1f).
    const count = g.display_options_count ?? g.total_options_count ?? 0;
    return `        <li class="related-game">
          <a class="related-game-link" href="/game/${g.app_id}/${slugify(g.title)}">
            <span class="related-game-title">${escapeHtml(g.title)}</span>
            <span class="related-game-meta">${count} option${count === 1 ? '' : 's'}<span class="related-game-sep" aria-hidden="true">·</span>${escapeHtml(g.label || '')}</span>
          </a>
        </li>`;
  }).join('\n');

  return `<section class="related-games" aria-labelledby="related-games-heading">
      <h2 id="related-games-heading">Related games</h2>
      <ul class="related-games-list">
${items}
      </ul>
    </section>`;
}

// Static, game-agnostic explainer for feedback #5 (general usage docs). The
// steps are identical for every game, so this is rendered once per page rather
// than per option.
const HOW_TO_APPLY_HTML = `
    <section class="how-to-apply" aria-labelledby="how-to-apply-heading">
      <h2 id="how-to-apply-heading">How to set a launch option on Steam</h2>
      <ol class="how-to-steps">
        <li>Open <strong>Steam</strong> and go to your <strong>Library</strong>.</li>
        <li><strong>Right-click</strong> the game and choose <strong>Properties</strong>.</li>
        <li>On the <strong>General</strong> tab, find the <strong>Launch Options</strong> field.</li>
        <li>Type or paste the option (e.g. <code>-windowed</code>) into the field. To use several at once, separate them with spaces (e.g. <code>-windowed -novid</code>).</li>
        <li>Close Properties. Steam saves automatically, and the option applies next time you launch the game.</li>
      </ol>
      <p class="how-to-note">To remove one, reopen the same field and delete the text. Options are game-specific; an option that helps one game may do nothing (or misbehave) in another.</p>
      <p class="how-to-warning"><strong>Worth knowing:</strong> a launch option can break a game's rendering, reset local settings, or trip anti-cheat in multiplayer. Read the description first, add one at a time, and treat anything rated above <strong>Safe</strong> as a deliberate experiment.</p>
    </section>`;

function render404() {
  return renderNotice('game');
}

/**
 * Any page path nothing else answered: a real 404 with the site's own page.
 * It used to be the homepage with a 200, so /game, /engine and any extra path
 * segment were indexable copies of the front page. The site has one
 * client-rendered page, `/`, and it never needed a fallback.
 */
export function pageNotFoundController(req, res) {
  // Which paths exist is fixed per deployment, and a deployment starts a fresh
  // edge cache, so this is safe to cache like any page. It matters for cost:
  // these paths are mostly crawlers probing (/api-docs, /game) and each uncached
  // one is a function invocation. Unlike a missing game, which can appear after
  // a scrape and so is never cached.
  res.set('Cache-Control', process.env.NODE_ENV === 'production' ? LONG_CACHE : 'no-store');
  res.status(404).type('html').send(renderNotice('page'));
}

/**
 * Answer for a page whose data could not be read. A database hiccup is not a
 * missing page: a 503 asks a crawler to come back, where a 404 would tell it
 * the page is gone. Sets no Cache-Control, so the edge never holds it.
 */
function sendUnavailable(res) {
  return res.status(503).set('Retry-After', '300').type('html')
    .send(renderNotice('unavailable'));
}

/**
 * A noindexed dead end for a request with nothing to show: a 404, or a 503
 * while the database is unreachable. Each opens onto the ramen alley with its
 * own line and a way back in (utils/deadEnds.js).
 *
 * @param {'page'|'game'|'engine'|'unavailable'} kind
 */
function renderNotice(kind) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>${DEAD_ENDS[kind].title} — Vanilla Slops</title>
  ${getCssHref() ? `<link rel="stylesheet" href="${getCssHref()}" />` : ''}
  <script src="/game-theme.js"></script>
</head>
<body class="seo-page dead-end-page">
  ${deadEndBodyHTML(kind)}
</body>
</html>`;
}

/**
 * GET /how-it-works — server-rendered methodology page. Static, honest content
 * about how the catalog is sourced, tagged, and validated. Facts confirmed
 * against the slop-scraper code (see docs/slop-scraper-followthrough.md §6).
 */
export async function howItWorksController(req, res) {
  // Figures are decorative-if-absent (getCatalogStats never throws), so the page
  // renders either way — but a page missing them is not held anywhere, or the
  // edge would serve it without its figures for the next hour.
  const stats = await getCatalogStats();
  // Only cache in production. Locally, an hour-long cache means every rebuild
  // leaves the browser holding HTML that points at a bundle hash which no longer
  // exists, so the page renders unstyled until a hard refresh.
  res.set('Cache-Control', process.env.NODE_ENV === 'production' && !stats.degraded
    ? 'public, max-age=3600'
    : 'no-store');
  res.type('html').send(renderHowItWorks(stats));
}

/**
 * The three-figure line under the subtitle. Omitted entirely when the counts
 * aren't available — a half-empty stat row looks broken in a way that no stat
 * row does. Deliberately excludes a "sources" count: the numbered list of
 * sources sits a few inches below it.
 */
function renderFigures({ games, options, lastUpdated } = {}) {
  if (!games || !options) return '';
  const updated = formatAddedDate(lastUpdated);
  const parts = [
    `<span><strong>${games.toLocaleString('en-US')}</strong> games catalogued</span>`,
    `<span><strong>${options.toLocaleString('en-US')}</strong> launch options</span>`,
  ];
  if (updated) {
    parts.push(`<span>last updated <strong>${escapeHtml(updated)}</strong></span>`);
  }
  return `    <p class="hiw-figures">${parts.join('<span class="hiw-figures-sep" aria-hidden="true">·</span>')}</p>\n`;
}

/** A chapter marker between the page's three movements. */
function movement(number, label) {
  return `    <div class="hiw-movement" role="separator" aria-label="${escapeHtml(label)}">
      <span class="hiw-movement-num">${number}</span>
      <span class="hiw-movement-label">${escapeHtml(label)}</span>
    </div>`;
}

function renderHowItWorks(stats) {
  const canonical = `${SITE_URL}/how-it-works`;
  const pageTitle = 'How Vanilla Slops Works — Sourcing, Tagging & Validation';
  const metaDesc = truncate(
    'Where our Steam launch options come from, how they are categorized and ' +
    'risk-rated, what "verified" actually means, and how to apply them.', 160
  );
  const css = getCssHref();

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Vanilla Slops', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'How it works', item: canonical },
    ],
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f0ebe1" />
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0d1017" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:site_name" content="Vanilla Slops" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <script type="application/ld+json">${jsonLdScript(breadcrumb)}</script>
  ${css ? `<link rel="stylesheet" href="${css}" />` : ''}
  <script src="/game-theme.js"></script>
  <script src="/nav-menu.js" defer></script>
${FONT_PRELOADS}
${ICON_LINK_TAGS}
</head>
<body class="seo-page">
${seoHeader({ current: 'how-it-works' })}

  <main class="seo-main how-it-works-page">
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a> <span aria-hidden="true">/</span> <span>How it works</span>
    </nav>

    <h1 class="seo-title">How Vanilla Slops Works</h1>
    <p class="seo-subtitle">
      A searchable catalog of community-sourced Steam launch options. Here's
      where the data comes from, what each field means, and where we draw the
      line on what we claim.
    </p>
${renderFigures(stats)}
    <div class="hiw-layout">
      <nav class="hiw-toc" aria-label="On this page">
        <div class="hiw-toc-inner">
          <p class="hiw-toc-title">On this page</p>
          <ol class="hiw-toc-list">
            <li><a href="#hiw-sources">Where the options come from</a></li>
            <li><a href="#hiw-tagging">How they're categorized and rated</a></li>
            <li><a href="#hiw-glossary">Field glossary</a></li>
            <li><a href="#how-to-apply-heading">Applying one on Steam</a></li>
            <li><a href="#hiw-validation">What we claim, and don't</a></li>
            <li><a href="#hiw-contribute">Suggesting an option</a></li>
            <li><a href="#hiw-ethos">What it stands for</a></li>
          </ol>
        </div>
      </nav>

      <div class="hiw-body">
${movement('I', 'Where the data comes from')}

    <section class="hiw-section" aria-labelledby="hiw-sources">
      <h2 id="hiw-sources">Where the launch options come from</h2>
      <p>Every option is gathered by a crawler we call <em>slop-scraper</em>,
      which reads from the places players already trust, in this order:</p>
      <ol class="hiw-pipeline">
        <li><strong>Curated &amp; engine-specific lists.</strong> Hand-picked
          options for known engines, plus a small set we curate ourselves.</li>
        <li><strong>PCGamingWiki.</strong> The community wiki's per-game pages.</li>
        <li><strong>Steam Community guides.</strong> Players' own write-ups, game
          by game.</li>
        <li><strong>ProtonDB.</strong> Linux and Steam Deck reports and tweaks.</li>
      </ol>
      <p>ProtonDB publishes its reports under the
      <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">Open
      Database License (ODbL)</a>, and the part of this catalog derived from
      them is available under the same licence on request:
      <a href="${dataRequestIssueUrl()}" target="_blank" rel="noopener noreferrer">ask on GitHub</a>
      and we'll send it to you.</p>
      <p>A few options carry the source <strong>Universal</strong> rather than a
      site name &mdash; flags that work across many games whatever the engine
      (<code>-high</code>, <code>-fullscreen</code>, <code>-console</code>),
      collected by hand rather than lifted from any one game's page.</p>
      <p>Find the same command on a dozen games and we store it once and share
      it, so <code>-windowed</code> never fills the catalog with copies. Updates
      run on demand rather than on a schedule &mdash; the scraper runs when
      there's time to run it, and new options arrive in batches. That's why every
      option wears an <strong>Added</strong> date instead of pretending to be a
      live feed.</p>
    </section>

    <section class="hiw-section" aria-labelledby="hiw-tagging">
      <h2 id="hiw-tagging">How options are categorized and risk-rated</h2>
      <p>Categories and risk levels come from a fixed rule set that reads the
      command itself and where it came from, so the same input always produces
      the same grade. <strong>Caution</strong> comes first: it marks flags
      that can cost you data or touch anti-cheat or security, such as
      <code>-noeac</code> and <code>+exec</code>, and <code>-threads</code> and
      <code>-high</code>, which can make a game stutter or starve other
      programs. Network and debug flags are otherwise
      <strong>Experimental</strong>, even when documented: documentation says
      what a flag does, not that changing netcode or developer tooling is free
      of side effects. Display, performance, audio and skip-intro flags we
      recognize earn a <strong>Safe</strong> grade, and anything the rules
      cannot place stays Experimental.</p>
    </section>

${movement('II', 'What you\'re looking at')}

    <section class="hiw-section" aria-labelledby="hiw-glossary">
      <h2 id="hiw-glossary">Field glossary</h2>
      <dl class="hiw-glossary">
        <dt><span class="risk-badge risk-safe">Safe</span></dt>
        <dd>Well-understood, low-impact tweaks (display, performance, audio,
          skip-intro).</dd>
        <dt><span class="risk-badge risk-caution">Caution</span></dt>
        <dd>Can cost you data, touch anti-cheat or security, or starve other
          programs. Know what it does first.</dd>
        <dt><span class="risk-badge risk-experimental">Experimental</span></dt>
        <dd>Network and debug flags, and anything the rules can't place. Try it
          on purpose.</dd>
        <dt>Category</dt>
        <dd>What an option does: Display, Performance, Audio, Network,
          Proton-Deck, Skip-Intro, or Debug-Dev. Some obscure flags stay
          Uncategorized.</dd>
        <dt>Engine</dt>
        <dd>The game's engine, shown on its page when we know it: the exact
          version where we have it (<em>id Tech 3</em>), otherwise the family
          (<em>id Tech</em>). When the engine is unknown we leave it off rather
          than guess.</dd>
        <dt>Source</dt>
        <dd>Where the option was found. When a stable link exists (say, ProtonDB),
          the source is clickable; otherwise it's shown as plain text.</dd>
        <dt>Added</dt>
        <dd>When the option entered the database.</dd>
        <dt>Last checked</dt>
        <dd>When it was last re-confirmed against its source (shown only when
          available).</dd>
      </dl>
    </section>
${HOW_TO_APPLY_HTML}
${movement('III', 'What we claim, and what we don\'t')}

    <section class="hiw-section" aria-labelledby="hiw-validation">
      <h2 id="hiw-validation">What "verified" means here (and what it doesn't)</h2>
      <p>We'd rather undersell it than oversell it. Here's where we stand:</p>
      <ul class="hiw-claims">
        <li>
          <h3>What we do</h3>
          <p>A save-gate turns away malformed or junk entries at the door, so
          what you see are real, well-formed commands from the sources above.</p>
        </li>
        <li>
          <h3>What we're building</h3>
          <p>A <strong>Last checked</strong> date that appears once an option has
          been re-confirmed against its source. No date
          yet means it hasn't come up for review, not that it's broken.</p>
        </li>
        <li>
          <h3>What we don't claim</h3>
          <p>Options are <em>sourced</em>, not personally tested on every game.
          Community voting isn't live, so we don't dangle vote counts as a trust
          signal. Read an option's description before you paste it in.</p>
        </li>
      </ul>
    </section>

    <section class="hiw-section" aria-labelledby="hiw-null">
      <h2 id="hiw-null">When a field is blank on purpose</h2>
      <p>Now and then you'll open an option and find no description, just a
      source link. When the only text a source offered was wrong, circular
      (<em>"use the -nomovie flag"</em>), or a pasted list of <em>other</em>
      flags, we store nothing and show the link instead. The same goes for a
      game that lists no options at all: most games simply don't have any
      documented. <strong>A blank field means we left it blank on
      purpose.</strong></p>
    </section>

    <section class="hiw-section" aria-labelledby="hiw-contribute">
      <h2 id="hiw-contribute">Know one we're missing?</h2>
      <p>If you know a launch option that isn't here, <a href="${suggestIssueUrl()}" target="_blank" rel="noopener noreferrer">suggest
      it on GitHub</a> and we'll review it against the sources above.</p>
    </section>

    <section class="hiw-section hiw-ethos" aria-labelledby="hiw-ethos">
      <h2 id="hiw-ethos">Where it came from, and what it stands for</h2>
      <p>Launch options are scattered across wikis, Steam guides and decade-old
      forum threads, and finding the right flag for one game costs you a handful
      of tabs and a guess about whether any of it is still true. We went looking
      for a single searchable place that listed them and cited its sources,
      couldn't find one, and built it.</p>
      <p>What that means in practice is a short list of commitments. The catalog
      is free and needs no account. There are no ads and no analytics, the site
      sets no cookies, and the only thing it remembers is whether you picked the
      light or dark theme, which stays in your own browser. Every option names
      where it came from, and when we don't know something we leave it blank
      rather than fill it in with something that sounds right.</p>
      <p>This is a small project, maintained by hand. We'd rather be the
      quickest way to an option you can trust than the biggest list of them.</p>
    </section>

      </div>
    </div>

    <!-- Outside .hiw-layout on purpose: centred on the page shell, so these line
         up with the site footer below them instead of with the prose column. -->
    <p class="hiw-signoff">The rest is up to you. <span class="hiw-frog" aria-hidden="true">${LOGO_HTML}</span></p>

    <p class="seo-footer-cta">
      <a href="/" class="seo-cta">Browse the full catalog of Steam launch options →</a>
    </p>
  </main>

${seoFooter({ current: 'how-it-works' })}
</body>
</html>`;
}


/**
 * GET /catalog — the option vocabulary as a graded bed.
 *
 * The page is a single idea: launch options are distributed by a violent power
 * law, and that is easier to feel than to state. Each layer is a reach tier;
 * the layer's depth is how many options live there and the type size is the
 * grain. Coarse rests on fine, which is what the distribution physically is.
 *
 * It is measured in OPTIONS, not links, and that is deliberate. Link totals
 * balloon whenever a documented engine flag is broadcast to newly identified
 * games, so link growth mostly reports how many engines we have identified —
 * never how much documentation arrived. The vocabulary is the honest unit, and
 * it is also the one that keeps this page legible as the catalogue grows: new
 * documentation thickens a layer, and an option that earns wider coverage moves
 * up through them.
 *
 * The markup below is complete on its own. The disturbance effect is added by
 * /catalog-grain.js afterwards and is never required to read the page.
 */
/**
 * The Bedrock's one-line claim about its own shape, worded from the figures.
 * It used to be a fixed "a handful cover thousands", which went false when
 * rev 24 took the widest option from thousands of games to hundreds.
 *
 * @param {{tiers?: Array, options?: number, singletons?: number}} grain
 * @returns {string} empty when there is nothing to describe
 */
export function reachSummary(grain) {
  const widest = grain?.tiers?.[0]?.options?.[0]?.reach || 0;
  if (!widest || !grain.options) return '';
  const span = widest >= 2000 ? 'thousands of games'
    : widest >= 1000 ? 'over a thousand games'
      : widest >= 100 ? 'hundreds of games'
        : `up to ${widest.toLocaleString('en-US')} games`;
  const singles = grain.singletons || 0;
  const tail = singles * 2 > grain.options ? '; most cover exactly one'
    : singles > 0 ? `; ${singles.toLocaleString('en-US')} cover exactly one`
      : '';
  return `The widest cover ${span}${tail}.`;
}

function renderCatalog(grain) {
  const canonical = `${SITE_URL}/catalog`;
  const pageTitle = 'The Bedrock: Every Launch Option We Publish';
  const summary = reachSummary(grain);
  const metaDesc = truncate(
    (grain.options > 0
      ? `Every one of the ${grain.options} launch options we publish, sorted by how ` +
        'many games it reaches.'
      : 'Every launch option we publish, sorted by how many games it reaches.')
    + (summary ? ` ${summary}` : ''), 160
  );
  const css = getCssHref();

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Vanilla Slops', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'The Bedrock', item: canonical },
    ],
  };

  // Everything below the bed quotes live figures, so it is written once and
  // omitted whole when there is nothing to quote. Rendering it against an empty
  // result produced sentences like "0 of 0 options are used by a single game",
  // which is worse than saying nothing.
  const hasData = grain.tiers.length > 0 && grain.options > 0;
  const top = grain.tiers[0]?.options?.[0];
  const second = grain.tiers[0]?.options?.[1];

  const figures = hasData ? `
    <ul class="cat-figures">
      <li><b>${grain.options.toLocaleString()}</b><span>options published</span></li>
      ${grain.gamesWithOptions != null ? `<li><b>${grain.gamesWithOptions.toLocaleString()}</b><span>games with an option</span></li>` : ''}
      <li><b>${grain.singletons.toLocaleString()}</b><span>used by one game</span></li>
    </ul>` : '';

  const bed = hasData ? `
    <h2 class="sr-only">The catalog by reach</h2>
    <div class="cat-bed" id="cat-bed">
      ${grain.tiers.map((t) => {
    const label = t.key === '1' ? '1 game' : `${t.key} games`;
    return `<section class="cat-layer" data-tier="${escapeHtml(t.key)}" aria-label="Options reaching ${escapeHtml(label)}">
        <h3 class="cat-layer-meta">
          <b>${t.options.length.toLocaleString()}</b>
          <span>${escapeHtml(label)}</span>
        </h3>
        <p class="cat-grain">${t.options.map((o) =>
      `<a class="cat-seed" href="/?optionSearch=${encodeURIComponent(o.command)}"
             title="${escapeHtml(o.command)}, used by ${o.reach.toLocaleString()} ${o.reach === 1 ? 'game' : 'games'}">${escapeHtml(o.command)}</a>`
    ).join('')}</p>
      </section>`;
  }).join('')}
    </div>` : `
    <p class="cat-unavailable">The catalog figures are briefly unavailable. Everything else on the site is unaffected. <a href="/">Search is right here</a>.</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f0ebe1" />
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0d1017" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:site_name" content="Vanilla Slops" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <script type="application/ld+json">${jsonLdScript(breadcrumb)}</script>
  ${css ? `<link rel="stylesheet" href="${css}" />` : ''}
  <script src="/game-theme.js"></script>
  <script src="/nav-menu.js" defer></script>
${FONT_PRELOADS}
${ICON_LINK_TAGS}
</head>
<body class="seo-page">
${seoHeader({ current: 'catalog' })}

  <main class="seo-main catalog-page">
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a> <span aria-hidden="true">/</span> <span>The Bedrock</span>
    </nav>

    <h1 class="seo-title">The Bedrock</h1>
    <p class="seo-subtitle">
      Every launch option we publish, sorted by how many games it reaches.
      ${summary}
    </p>
    ${figures}

    ${bed}

    ${hasData ? `<p class="cat-caption">
      Each layer is a reach tier. Its depth is how many options live there;
      the type size is the grain. Click any command to search for it.
    </p>` : ''}

    ${hasData ? `<section class="cat-note">
      <h2>What you are looking at</h2>
      <p>
        ${top && second ? `<code>${escapeHtml(top.command)}</code> reaches
        ${top.reach.toLocaleString()} games and <code>${escapeHtml(second.command)}</code>
        reaches ${second.reach.toLocaleString()}. Options this wide belong to a tool
        or an engine rather than to any one game: a Linux wrapper that runs around
        whatever you launch, or a flag read by the engine itself.` : ''}
        Below that the ground drops away fast: ${grain.singletons.toLocaleString()} of
        ${grain.options.toLocaleString()} options are used by a single game.
      </p>
      <p>
        That bottom layer is the bedrock: flags that matter to one game and
        nothing else, which are the hardest kind to find anywhere.
      </p>

      <h2>What it deliberately does not say</h2>
      <p>
        Reach is not quality. The widest options are wide because they are engine-level
        or tool-level, not because they are the best launch options. 
        The flag that you are looking for is far more likely to be down in the fine material. 
        We're big sedimentary guys around here.
      </p>
      <p>
        This page counts <strong>launch options</strong>, never links. The number of
        game-to-option connections grows every time a documented engine flag is applied
        to newly identified games, so it mostly measures how many engines we have
        recognized <i>so far</i>. New documentation thickens a layer, and an option that earns wider coverage moves up through them.
      </p>
    </section>` : ''}

    <p class="seo-footer-cta">
      <a href="/" class="seo-cta">${hasData
    ? `Search all ${grain.games.toLocaleString()} games →`
    : 'Search all games →'}</a>
    </p>
  </main>
${seoFooter({ current: 'catalog' })}
  <script src="/catalog-grain.js" defer></script>
</body>
</html>`;
}

/**
 * GET /catalog — never fails on data. getCatalogGrain returns an empty result
 * rather than throwing, and the renderer degrades to an explanatory line. A
 * degraded page is served but never held: it used to be cached for a day with
 * its figures missing.
 */
export async function catalogController(req, res) {
  const grain = await getCatalogGrain();
  // Same reasoning as howItWorksController: caching locally leaves the browser
  // holding HTML that points at a bundle hash a rebuild has already replaced.
  res.set('Cache-Control', process.env.NODE_ENV === 'production' && !grain.degraded ? LONG_CACHE : 'no-store');
  res.type('html').send(renderCatalog(grain));
}

/**
 * GET /engine/:slug — one engine's documented flags, and every game built on
 * it that has an option to show. utils/engineHubs.js decides which engines
 * have a page, and why the flags come from their label rather than their links.
 */
export async function engineHubController(req, res) {
  let index;
  try {
    index = await getEngineHubIndex();
  } catch (err) {
    console.error('engine hub error:', err);
    reportError(err, { tags: { route: 'GET /engine/:slug' } });
    return sendUnavailable(res);
  }

  const { hub, canonical } = resolveHub(index.hubs, req.params.slug);
  // Both answers below are held at the edge, so a burst of made-up slugs is not
  // a function call apiece. The 404 for an hour only: a scrape can add a hub.
  const production = process.env.NODE_ENV === 'production';
  if (!hub) {
    res.set('Cache-Control', production ? MISSING_CACHE : 'no-store');
    return res.status(404).type('html')
      .send(renderNotice('engine'));
  }
  // A bare path, never the query: Vercel's `/engine/:path*` rewrite writes the
  // slug into it as `path=`, the parameter that leaked out of the game-page
  // redirect on 2026-09-27.
  if (!canonical) {
    res.set('Cache-Control', production ? LONG_CACHE : 'no-store');
    return res.redirect(301, `/engine/${hub.slug}`);
  }

  res.set('Cache-Control', process.env.NODE_ENV === 'production' ? LONG_CACHE : 'no-store');
  res.type('html').send(renderEngineHub(
    hub,
    index.optionsByEngine.get(hub.engine) || [],
    index.gamesByEngine.get(hub.engine) || [],
  ));
}

function renderEngineHub(hub, options, games) {
  const { engine, slug } = hub;
  const canonical = `${SITE_URL}/engine/${slug}`;
  const gameCount = games.length.toLocaleString('en-US');
  const optionWord = options.length === 1 ? 'launch option' : 'launch options';
  const pageTitle = `${engine} Launch Options`;
  const metaDesc = truncate(
    `${options.length} ${optionWord} documented for ${engine}, each with its source, ` +
    `and the ${gameCount} Steam games built on it that have launch options here.`, 160
  );
  const css = getCssHref();

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Vanilla Slops', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: engine, item: canonical },
    ],
  };

  const gameItems = games.map((g) => {
    const n = g.display_options_count;
    return `        <li><a href="/game/${g.app_id}/${slugify(g.title)}">${escapeHtml(g.title)}</a>` +
      `<span class="hub-game-count">${n}<span class="sr-only"> launch option${n === 1 ? '' : 's'}</span></span></li>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f0ebe1" />
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0d1017" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <link rel="canonical" href="${canonical}" />
${hub.indexable ? '' : `  <!-- Below the hub thresholds in utils/engineHubs.js: reachable from its
       games' pages, but too thin to offer a search engine. -->
  <meta name="robots" content="noindex, follow" />
`}  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:site_name" content="Vanilla Slops" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <script type="application/ld+json">${jsonLdScript(breadcrumb)}</script>
  ${css ? `<link rel="stylesheet" href="${css}" />` : ''}
  <script src="/game-theme.js"></script>
  <script src="/nav-menu.js" defer></script>
  <script src="/game-copy.js" defer></script>
${FONT_PRELOADS}
${ICON_LINK_TAGS}
</head>
<body class="seo-page">
${seoHeader()}

  <main class="seo-main hub-page">
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a> <span aria-hidden="true">/</span> <span>${escapeHtml(engine)}</span>
    </nav>

    <span class="seo-eyebrow">Engine</span>
    <h1 class="seo-title">${escapeHtml(engine)} launch options</h1>
    <p class="seo-subtitle">
      ${options.length} ${optionWord} documented for ${escapeHtml(engine)}, and the
      ${gameCount} games built on it that have launch options here.
    </p>

    <section class="hub-section game-options" aria-labelledby="hub-options-heading">
      <h2 id="hub-options-heading">Documented for ${escapeHtml(engine)}</h2>
      ${renderOptionList(options, { escapeHtml, idPrefix: 'hub' })}
      <p class="hub-note">An engine flag is read by the engine, so it usually
      carries across the games built on it. Not always: engine versions differ,
      and a developer can change what their build accepts. Each game's own page
      lists anything documented for that game specifically.</p>
    </section>

    ${HOW_TO_APPLY_HTML}

    <section class="hub-section" aria-labelledby="hub-games-heading">
      <h2 id="hub-games-heading">${escapeHtml(engine)} games with launch options</h2>
      <p class="hub-note">Each with the number of launch options its page lists.</p>
      <ul class="hub-games-list">
${gameItems}
      </ul>
    </section>

    <p class="seo-footer-cta">
      <a href="/?engine=${escapeHtml(encodeURIComponent(engine))}" class="seo-cta">Search and filter ${escapeHtml(engine)} games →</a>
    </p>
  </main>

${seoFooter({ current: 'engine' })}
</body>
</html>`;
}

// The examples the guide's prose points at. They are read from the catalogue
// at request time (getGuideData), so the text, source and dates on each card
// are the catalogue's own and cannot drift from it.
const GUIDE_LINUX = [
  'gamemoderun %command%', 'mangohud %command%', 'PROTON_USE_WINED3D=1', 'PROTON_NO_ESYNC=1',
  'PROTON_ENABLE_NVAPI=1', 'PROTON_FORCE_LARGE_ADDRESS_AWARE=1', 'PROTON_LOG=1',
];
const GUIDE_READ_FIRST = ['-high'];
// The stacking order, shown once: variables, wrappers, %command%, game flags.
const GUIDE_STACK_EXAMPLE = 'PROTON_NO_ESYNC=1 gamemoderun %command% -novid';

// The guide's "same job, different words" table. Each cell names the
// catalogue commands it stands on (`needs`) and what it prints (`show`, which
// may add a value: `-w` prints as `-w 1920`). A cell prints only when every
// command it needs is published AND labelled for that engine, so a withdrawn
// or relabelled option empties its cell rather than leaving a claim the
// catalogue no longer makes. A row with no cells left is dropped.
const ENGINE_TABLE_ENGINES = [
  { engine: 'Unity Engine', label: 'Unity' },
  { engine: 'Unreal Engine', label: 'Unreal' },
  { engine: 'Source Engine', label: 'Source' },
];
const ENGINE_TABLE_ROWS = [
  { job: 'Windowed', cells: {
    'Unity Engine': { needs: ['-screen-fullscreen'], show: '-screen-fullscreen 0' },
    'Unreal Engine': { needs: ['-windowed'] },
    'Source Engine': { needs: ['-windowed'] },
  } },
  { job: 'Borderless', cells: {
    'Unity Engine': { needs: ['-popupwindow'] },
    'Source Engine': { needs: ['-windowed', '-noborder'], show: '-windowed -noborder' },
  } },
  { job: 'Resolution', cells: {
    'Unity Engine': { needs: ['-screen-width', '-screen-height'], show: '-screen-width 1920 -screen-height 1080' },
    'Unreal Engine': { needs: ['-ResX=1920', '-ResY=1080'], show: '-ResX=1920 -ResY=1080' },
    'Source Engine': { needs: ['-w', '-h'], show: '-w 1920 -h 1080' },
  } },
  { job: 'DirectX 11', cells: {
    'Unity Engine': { needs: ['-force-d3d11'] },
    'Unreal Engine': { needs: ['-dx11'] },
  } },
  { job: 'DirectX 12', cells: {
    'Unity Engine': { needs: ['-force-d3d12'] },
    'Unreal Engine': { needs: ['-dx12'] },
  } },
  { job: 'Vulkan', cells: {
    'Unity Engine': { needs: ['-force-vulkan'] },
  } },
  { job: 'Skip intros', cells: {
    'Unreal Engine': { needs: ['-nostartupmovies'] },
    'Source Engine': { needs: ['-novid'] },
  } },
  { job: 'Frame cap', cells: {
    'Source Engine': { needs: ['+fps_max'], show: '+fps_max 144' },
  } },
];
const ENGINE_TABLE_COMMANDS = [...new Set(ENGINE_TABLE_ROWS.flatMap((row) =>
  Object.values(row.cells).flatMap((cell) => cell.needs)))];

/**
 * A flag that copies itself when clicked or tapped (game-copy.js binds
 * `.flag-copy`). Each flag-and-value group stays on one line, but two groups
 * may wrap apart: `-screen-width 1920` / `-screen-height 1080`.
 *
 * @param {string} shown - what the page prints
 * @param {string} [pasted] - what the clipboard gets, when it differs
 * @returns {string}
 */
function copyFlagHTML(shown, pasted = shown) {
  const groups = shown.split(/ (?=[-+])/).map((g) => `<span class="flag-word">${escapeHtml(g)}</span>`);
  return `<button type="button" class="flag-copy" data-command="${escapeHtml(pasted)}" ` +
    `aria-label="Copy ${escapeHtml(pasted)}"><code>${groups.join(' ')}</code></button>`;
}

/**
 * The engine table's markup, or '' when the catalogue backs none of it.
 *
 * @param {Map<string, Object>} options - published options by command
 * @param {Array<{engine: string, slug: string}>} hubs - indexable engine hubs
 * @returns {string}
 */
export function renderEngineTable(options, hubs) {
  const backs = (cell, engine) => cell.needs.every((command) =>
    (options.get(command)?.engine_compatibility || []).includes(engine));
  const rows = ENGINE_TABLE_ROWS
    .map((row) => ({
      job: row.job,
      cells: ENGINE_TABLE_ENGINES.map(({ engine }) => {
        const cell = row.cells[engine];
        return cell && backs(cell, engine) ? (cell.show || cell.needs[0]) : '';
      }),
    }))
    .filter((row) => row.cells.some(Boolean));
  if (rows.length === 0) return '';

  const hubSlug = new Map(hubs.map((h) => [h.engine, h.slug]));
  const head = ENGINE_TABLE_ENGINES.map(({ engine, label }) => {
    const slug = hubSlug.get(engine);
    const name = slug ? `<a href="/engine/${escapeHtml(slug)}">${label}</a>` : label;
    return `<th scope="col">${name}</th>`;
  }).join('');
  const body = rows.map((row) => {
    const cells = row.cells.map((text, i) => (text
      ? `<td data-engine="${ENGINE_TABLE_ENGINES[i].label}">${copyFlagHTML(text)}</td>`
      : '<td class="flag-none"><span class="sr-only">None documented</span></td>')).join('');
    return `          <tr><th scope="row">${escapeHtml(row.job)}</th>${cells}</tr>`;
  }).join('\n');

  return `      <div class="flag-table-wrap">
        <table class="flag-table flag-table--engines">
          <caption class="sr-only">The same launch option in Unity, Unreal and Source</caption>
          <thead><tr><td></td>${head}</tr></thead>
          <tbody>
${body}
          </tbody>
        </table>
      </div>
      <p class="flag-table-note">Click any flag to copy it. No entry means we haven't found it documented for that engine.</p>`;
}

/**
 * The guide's Linux list: each command, what it does and who documents it,
 * all the catalogue's own. Only Safe options with a description are listed,
 * so a row that is reclassified or loses its text drops out. The trailing
 * "(Linux)" or "(Linux, Proton)" on a description is left off: the section
 * already says it.
 *
 * @param {Map<string, Object>} options - published options by command
 * @returns {string}
 */
export function renderLinuxTable(options) {
  const rows = GUIDE_LINUX
    .map((command) => options.get(command))
    .filter((o) => o && o.risk_level === 'safe' && o.description);
  if (rows.length === 0) return '';

  const body = rows.map((o) => {
    const desc = o.description.replace(/\s*\(Linux(?:, Proton)?\)$/, '');
    const url = safeHttpUrl(o.source_url);
    const name = escapeHtml(humanizeSource(o.source));
    const source = url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${name}</a>` : name;
    return `          <tr><td class="flag-cmd">${copyFlagHTML(o.command, pasteableCommand(o, o.command))}</td>` +
      `<td class="flag-does">${escapeHtml(desc)}</td><td class="flag-src">${source}</td></tr>`;
  }).join('\n');

  return `      <div class="flag-table-wrap">
        <table class="flag-table flag-table--list">
          <caption class="sr-only">Common Proton variables and Linux wrappers</caption>
          <thead><tr><th scope="col">Command</th><th scope="col">What it does</th><th scope="col">Documented by</th></tr></thead>
          <tbody>
${body}
          </tbody>
        </table>
      </div>`;
}

// Where Valve documents the `%command%` form, in the README section that
// states it: "Set the variable, followed by `%command%`."
const PROTON_RUNTIME_DOCS = 'https://github.com/ValveSoftware/Proton#runtime-config-options';

/**
 * GET /steam-launch-options — the page for the head term. /how-it-works
 * explains how this catalogue is built; this explains launch options
 * themselves, and every factual line in it is either a card from the catalogue
 * or linked to the documentation it came from.
 */
export async function guideController(req, res) {
  let hubsFailed = false;
  const [data, hubs] = await Promise.all([
    getGuideData([...GUIDE_LINUX, ...GUIDE_READ_FIRST, ...ENGINE_TABLE_COMMANDS]),
    getEngineHubIndex()
      .then((index) => index.hubs.filter((h) => h.indexable))
      .catch((err) => {
        console.error('guide: engine hubs unavailable:', err);
        hubsFailed = true;
        return [];
      }),
  ]);

  // A page rendered without its data is still worth serving, but not worth
  // holding at the edge.
  const degraded = hubsFailed || data.options.size === 0;
  res.set('Cache-Control', process.env.NODE_ENV === 'production' && !degraded ? LONG_CACHE : 'no-store');
  res.type('html').send(renderGuide(data, hubs));
}

function renderGuide({ options, featured }, hubs) {
  const canonical = `${SITE_URL}/steam-launch-options`;
  const pageTitle = 'Steam Launch Options & Commands';
  const metaDesc = truncate(
    'How to set a Steam launch option, the commands Unity, Unreal and Source each read, ' +
    'and how %command% works on Linux and Steam Deck.', 160
  );
  const css = getCssHref();

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Vanilla Slops', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Steam launch options, explained', item: canonical },
    ],
  };

  // Each list gets its own id prefix: the guide shows more than one.
  let cardList = 0;
  const cards = (commands) => renderOptionList(
    commands.map((c) => options.get(c)).filter(Boolean),
    { escapeHtml, idPrefix: `guide${++cardList}` },
  );
  const readFirstCards = cards(GUIDE_READ_FIRST);
  const engineTable = renderEngineTable(options, hubs);

  // Dense link lists, the engine pages' own, not cards: sixteen cards stood
  // 1,400px tall on a phone. The count is spelled out because, unlike a hub's
  // list, nothing above it says what the number counts.
  const linkItem = (href, title, n) => `        <li><a href="${href}">${escapeHtml(title)}</a>` +
    `<span class="hub-game-count">${n.toLocaleString('en-US')} option${n === 1 ? '' : 's'}</span></li>`;

  const engineCards = hubs.map((h) => linkItem(`/engine/${h.slug}`, h.engine, h.flags)).join('\n');

  const gameCards = featured.map((g) => linkItem(
    `/game/${g.app_id}/${slugify(g.title)}`, g.title, g.display_options_count,
  )).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f0ebe1" />
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0d1017" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:site_name" content="Vanilla Slops" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <script type="application/ld+json">${jsonLdScript(breadcrumb)}</script>
  ${css ? `<link rel="stylesheet" href="${css}" />` : ''}
  <script src="/game-theme.js"></script>
  <script src="/nav-menu.js" defer></script>
  <script src="/game-copy.js" defer></script>
${FONT_PRELOADS}
${ICON_LINK_TAGS}
</head>
<body class="seo-page">
${seoHeader({ current: 'guide' })}

  <main class="seo-main guide-page">
    <nav class="seo-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a> <span aria-hidden="true">/</span> <span>Steam launch options, explained</span>
    </nav>

    <span class="seo-eyebrow">Guide</span>
    <h1 class="seo-title">Steam launch options, explained</h1>
    <p class="seo-subtitle">
      What a launch option is, how to set one, and why the same flag can work in
      one game and do nothing in the next.
    </p>

    <section class="hiw-section" aria-labelledby="guide-what">
      <h2 id="guide-what">What a launch option is</h2>
      <p>A launch option is text that Steam adds to a game's command line when it
      starts the game. Apart from one placeholder, covered below, Steam passes that
      text along untouched, and the game decides what it means. <code>-novid</code>
      skips the intro video in a Source engine game because the Source engine looks
      for it, not because Steam does anything with it.</p>
      <p>So there is no single list of Steam launch options that works everywhere.
      Each engine reads its own, and many games add more of their own on top. That
      is why every option in this catalogue is listed against the games it applies
      to, and names where it was documented.</p>
    </section>

    ${HOW_TO_APPLY_HTML}

    <section class="hiw-section" aria-labelledby="guide-engines">
      <h2 id="guide-engines">Flags belong to engines</h2>
      <p>Every engine has its own vocabulary, so the same fix goes by a different
      name in each. Here it is in the three you'll run into most:</p>
${engineTable}
${engineCards ? `      <p>Every engine with enough documented flags has a page of its own:</p>
      <ul class="hub-games-list guide-links">
${engineCards}
      </ul>` : ''}
    </section>

    <section class="hiw-section" aria-labelledby="guide-command">
      <h2 id="guide-command"><code>%command%</code>, Linux and Steam Deck</h2>
      <p>The placeholder is <code>%command%</code>. Steam replaces it with the
      command that starts the game, so whatever you write before it runs first.
      That is how a tool that wraps the game, or an environment variable for Proton
      (the compatibility layer Steam uses to run Windows games on Linux and Steam
      Deck), gets in ahead of the game. <a href="${PROTON_RUNTIME_DOCS}" target="_blank"
      rel="noopener noreferrer">Valve's Proton documentation</a> gives the form: set
      the variable, followed by <code>%command%</code>.</p>
      <p>Leave <code>%command%</code> out and Steam hands the same text to the game
      as an ordinary flag instead, so the wrapper never runs and the variable is
      never set.</p>
${renderLinuxTable(options)}
      <p class="guide-stack-lead">Need more than one? Variables first, then wrappers, then
      <code>%command%</code>, then the game's own flags:</p>
      <pre class="guide-stack"><code>${tintCommandHTML(GUIDE_STACK_EXAMPLE, escapeHtml)}</code></pre>
    </section>

    <section class="hiw-section" aria-labelledby="guide-read">
      <h2 id="guide-read">Read what a flag does before you paste it</h2>
      <p>Advice about launch options tends to outrun its documentation. Every option
      here carries its source, and its effect line says what that source actually
      claims.${readFirstCards ? ' For example:' : ''}</p>
      ${readFirstCards}
    </section>
${gameCards ? `
    <section class="hiw-section" aria-labelledby="guide-games">
      <h2 id="guide-games">Launch options for popular games</h2>
      <ul class="hub-games-list guide-links">
${gameCards}
      </ul>
    </section>
` : ''}
    <p class="seo-footer-cta">
      <a href="/" class="seo-cta">Search every game's launch options →</a>
    </p>
  </main>

${seoFooter({ current: 'guide' })}
</body>
</html>`;
}

/**
 * GET /sitemap.xml — lists the homepage, the guide, the indexable engine hubs
 * and every game-with-options page.
 */
export async function sitemapController(req, res) {
  try {
    const [games, hubs] = await Promise.all([
      getGamesForSitemap(),
      // Hubs are a handful of URLs among thousands; losing them for one fetch
      // is better than failing the whole sitemap.
      getEngineHubIndex()
        .then((index) => index.hubs.filter((h) => h.indexable))
        .catch((err) => {
          console.error('sitemap: engine hubs unavailable:', err);
          return [];
        }),
    ]);
    const urls = [
      `  <url><loc>${SITE_URL}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      `  <url><loc>${SITE_URL}/steam-launch-options</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>`,
      `  <url><loc>${SITE_URL}/how-it-works</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
      `  <url><loc>${SITE_URL}/catalog</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>`,
      ...hubs.map((h) => `  <url><loc>${xmlEscape(`${SITE_URL}/engine/${h.slug}`)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`),
      ...games.map((g) => {
        const loc = `${SITE_URL}/game/${g.app_id}/${slugify(g.title)}`;
        const lastmod = g.updated_at ? `<lastmod>${new Date(g.updated_at).toISOString().slice(0, 10)}</lastmod>` : '';
        return `  <url><loc>${xmlEscape(loc)}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.7</priority></url>`;
      }),
    ];

    res.set('Cache-Control', 'public, max-age=86400');
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  } catch (err) {
    console.error('sitemap error:', err);
    reportError(err, { tags: { route: 'GET /sitemap.xml' } });
    res.status(500).type('text/plain').send('sitemap generation failed');
  }
}
