/**
 * @fileoverview Catalogue figures, measured now — `npm run db:stats`.
 *
 * Any count written into a document goes stale the day it is written, and the
 * catalogue changes with every scrape. This prints the current figures instead,
 * so no one has to trust a remembered one.
 *
 * The figures the site prints come from the same service functions the pages
 * call (getCatalogStats for /how-it-works, getCatalogGrain for /catalog,
 * getGamesForSitemap for /sitemap.xml), so they match the live pages by
 * construction rather than by a second copy of their queries. The rest are
 * head counts and paged reads, read-only throughout.
 *
 * Exits 1 if any read failed or came back degraded: a partial figure printed
 * as if it were whole is the thing this script exists to prevent.
 */

import supabase from '../config/supabaseClient.js';
import {
  getCatalogStats,
  getCatalogGrain,
  getGamesForSitemap,
} from '../services/gamesService.js';

/** Exact row count, without reading the rows. */
async function headCount(table, filter = (q) => q) {
  const { count, error } = await filter(
    supabase.from(table).select('*', { count: 'exact', head: true })
  );
  if (error) throw new Error(`${table}: ${error.message}`);
  return count;
}

/** Every row, paged past the 1,000-row cap. */
async function allRows(table, columns, orderBy) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table).select(columns).order(orderBy).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

function tally(rows, key) {
  const counts = new Map();
  for (const row of rows) {
    const value = row[key] ?? '(none)';
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const n = (x) => (x == null ? 'n/a' : x.toLocaleString('en-US'));
const line = (label, value) => console.log(`  ${label.padEnd(44)}${value}`);

async function main() {
  const [
    stats, grain, sitemap, publishedGames,
    rawGames, rawOptions, rawLinks, duplicates,
    noDescription, protonLinks, votedOptions,
  ] = await Promise.all([
    getCatalogStats(),
    getCatalogGrain(),
    getGamesForSitemap(),
    allRows('public_games', 'app_id, engine, engine_source', 'app_id'),
    headCount('games'),
    headCount('launch_options'),
    headCount('game_launch_options'),
    headCount('games', (q) => q.not('duplicate_of', 'is', null)),
    headCount('public_launch_options', (q) => q.is('description', null)),
    headCount('game_launch_options', (q) => q.ilike('source_url', '%protondb%')),
    headCount('launch_options', (q) => q.or('upvotes.neq.0,downvotes.neq.0')),
  ]);

  const engines = tally(publishedGames, 'engine');
  const sources = tally(publishedGames, 'engine_source');
  const unknown = engines.find(([e]) => e === 'Unknown')?.[1] ?? 0;
  const unsourced = sources.find(([s]) => s === '(none)')?.[1] ?? 0;
  const withNone = grain.gamesWithOptions == null ? null : stats.games - grain.gamesWithOptions;

  console.log(`\n  Vanilla Slops — catalogue figures, ${new Date().toISOString()}\n`);

  console.log('  Raw tables (includes rows the site hides)');
  line('games', n(rawGames));
  line('launch_options', n(rawOptions));
  line('game_launch_options (links)', n(rawLinks));

  console.log('\n  What the site prints');
  line('published games (/how-it-works)', n(stats.games));
  line('  hidden as duplicates', n(duplicates));
  line('published options (/how-it-works)', n(stats.options));
  line('  hidden by public_launch_options', n(rawOptions - (stats.options ?? 0)));
  line('newest published option', stats.lastUpdated ?? 'n/a');
  line('games with an option (/catalog)', n(grain.gamesWithOptions));
  line('published games with none', n(withNone));
  line('visible links (published option, published game)', n(grain.links));
  line('options used by one game (/catalog)', n(grain.singletons));
  line('sitemap game URLs', n(sitemap.length));

  console.log('\n  Data shape (published rows)');
  line('options with no description', n(noDescription));
  line('links citing ProtonDB (all links)', n(protonLinks));
  line('options with a non-zero vote', n(votedOptions));
  line('distinct engine values', n(engines.length));
  line('top engines', engines.slice(0, 5).map(([e, c]) => `${e} ${n(c)}`).join(', '));
  line('engine_source', sources.map(([s, c]) => `${s} ${n(c)}`).join(', '));

  const problems = [];
  if (stats.degraded) problems.push('getCatalogStats came back degraded');
  if (grain.degraded) problems.push('getCatalogGrain came back degraded');
  if (unsourced !== unknown) {
    problems.push(`${unsourced} games have no engine_source but ${unknown} are Unknown; they should be the same rows`);
  }
  const notes = [];
  if (grain.gamesWithOptions != null && sitemap.length !== grain.gamesWithOptions) {
    notes.push(`the sitemap lists ${n(sitemap.length)} games but ${n(grain.gamesWithOptions)} have an option to show`);
  }

  for (const note of notes) console.log(`\n  ! ${note}`);
  if (problems.length) {
    for (const p of problems) console.error(`\n  ✖ ${p}`);
    console.error('');
    process.exit(1);
  }
  console.log('\n  ✔ every read complete\n');
  process.exit(0);
}

main().catch((error) => {
  console.error(`\n  ✖ ${error.message}\n`);
  process.exit(1);
});
