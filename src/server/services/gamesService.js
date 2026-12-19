import supabase from '../config/supabaseClient.js';
import HttpError from '../models/httpError.js';
import { FEATURED_APP_IDS, FEATURED_RANK, FEATURED_ID_LIST } from '../config/featuredGames.js';
import { mergeRelatedTiers } from '../utils/relatedGames.js';
import { buildPhantomMap, withDisplayCounts } from '../utils/optionCounts.js';
import { rankBrowsableOptions } from '../utils/optionRanking.js';
import { sanitizeOrFilterValue, toOrFilterTerms } from '../utils/searchTerms.js';
import { dedupeKey } from '../utils/searchNormalize.js';
import { groupIntoTiers } from '../utils/grainTiers.js';
import { countEngineFlags, selectHubs } from '../utils/engineHubs.js';
import { resolveProvenance, compareGameOptions } from '../utils/optionProvenance.js';
import { MAX_ROWS } from '../utils/rowCap.js';

// Deliberately smaller than the exact-match limit. These are guesses, and a
// long list of guesses reads as the search not working rather than as help —
// past about five the marginal suggestion is always worse than the last.
const FUZZY_SUGGESTION_LIMIT = 5;

// Which heading a suggestion keeps when the same string matched as more than
// one kind of thing. Lower wins.
const TYPE_RANK = { title: 0, developer: 1, publisher: 2 };

const CATEGORY_FOR_KIND = {
  title: 'Games',
  developer: 'Developers',
  publisher: 'Publishers'
};

const FACETS_TTL_MS = 5 * 60 * 1000;

// PostgREST answers an offset past the last row with 416 and this code, not
// an empty page. Past the end is an ordinary request (a stale bookmark, a
// shrunken result set), so both listing paths re-ask for the count alone and
// return no rows. It used to surface as a 500 from page 151 onward.
const RANGE_NOT_SATISFIABLE = 'PGRST103';

/**
 * A short, safe name for a failed Supabase read, for the thrown error and so
 * for Sentry. Without it a report said only "Failed to fetch game with ID
 * 40420" and the cause was lost with Vercel's hour of runtime logs
 * (2026-11-26). A PostgREST or Postgres code is sent alone, because a coded
 * error such as a filter parse failure can echo the visitor's search back. A
 * network failure or timeout has no code, and no visitor input in its message.
 *
 * @param {{ code?: string, message?: string } | null | undefined} error
 * @returns {string}
 */
function dbErrorDetail(error) {
  return error?.code || error?.message || 'no detail';
}
const _facetsCache = { data: null, expiresAt: 0 };

// Catalog totals for the /how-it-works figures line. Deliberately NOT folded
// into _facetsCache: that cache sits on the hot path of every initial catalog
// load, and these counts belong to a page most visitors never open. Its own
// long TTL means ~24 DB reads a day total, whatever the traffic.
const STATS_TTL_MS = 60 * 60 * 1000;
const _statsCache = { data: null, expiresAt: 0 };

// The /catalog page reads the whole option vocabulary in one go. It changes
// only when the scraper is run by hand, so it is cached far longer than the
// filter facets — the page is also edge-cached, and this exists to stop a cold
// serverless instance re-deriving it on every miss.
const GRAIN_TTL_MS = 6 * 60 * 60 * 1000;
const _grainCache = { data: null, expiresAt: 0 };

// The engine hubs and the /steam-launch-options guide change on the same
// schedule as /catalog — only when the scraper is run — so they share its TTL.
const _hubsCache = { data: null, expiresAt: 0 };
const _guideCache = { key: '', data: null, expiresAt: 0 };

// Everything seoController's renderOption() reads, so an option card on a hub
// or the guide looks exactly like one on a game page.
const OPTION_CARD_COLUMNS = 'id, command, description, source, source_url, created_at, ' +
  'last_verified_at, verification_method, usage_example, effect, risk_level, ' +
  'categories, engine_compatibility, upvotes';


// app_id → number of links pointing at options `public_launch_options` hides.
// Small and slow-moving (39 games, 55 links at the time of writing), and only
// changes when the scraper runs, so it gets a long TTL and is computed once
// rather than per request.
const PHANTOM_TTL_MS = 60 * 60 * 1000;
const _phantomCache = { data: null, expiresAt: 0 };

/**
 * Serve a per-instance cache, and share one fetch between every caller that
 * arrives while it is running.
 *
 * Each cache above used to store its result only once the fetch finished, so
 * K requests reaching a cold instance together ran K complete fetches (the
 * facets alone are about twenty queries). Right after a deploy, when every
 * edge region is empty, that is exactly how a burst arrives.
 *
 * A fetch that throws, or a result `keep` rejects, is not cached: the callers
 * already waiting get that answer, and the next one starts afresh.
 *
 * @template T
 * @param {{data: T|null, expiresAt: number}} cache - One of the caches above
 * @param {number} ttlMs
 * @param {() => Promise<T>} compute
 * @param {{key?: string, keep?: (data: T) => boolean}} [options] - `key`
 *   separates results computed from different inputs
 * @returns {Promise<T>}
 */
function sharedCached(cache, ttlMs, compute, { key = '', keep = () => true } = {}) {
  if (cache.data && cache.key === key && Date.now() < cache.expiresAt) {
    return Promise.resolve(cache.data);
  }
  if (cache.pending && cache.pendingKey === key) return cache.pending;

  const pending = Promise.resolve()
    .then(compute)
    .then((data) => {
      // A fetch for a different key that started later owns the cache now.
      if (keep(data) && cache.pendingKey === key) {
        cache.data = data;
        cache.key = key;
        cache.expiresAt = Date.now() + ttlMs;
      }
      return data;
    })
    .finally(() => {
      if (cache.pending === pending) cache.pending = null;
    });
  cache.pending = pending;
  cache.pendingKey = key;
  return pending;
}

/**
 * @fileoverview Games service layer providing data access
 * Handles logic database operations for Steam games and their launch options
 * Implements search, filter, and pagination
 */

/**
 * @typedef {Object} GameFilter
 * @property {string} [search=''] - Search term for title, developer, publisher
 * @property {string} [searchQuery=''] - Alternative search parameter name
 * @property {string} [genre=''] - Game genre filter
 * @property {string} [engine=''] - Game engine filter
 * @property {string} [platform=''] - Platform filter
 * @property {string} [developer=''] - Developer name filter
 * @property {string} [category=''] - Game category filter
 * @property {string} [options=''] - Launch options filter type
 * @property {string} [year=''] - Release year filter
 * @property {string} [releaseYear=''] - Alternative year parameter name
 * @property {string} [sort='title'] - Sort field
 * @property {string} [order='asc'] - Sort order (asc/desc)
 * @property {number} [page=1] - Page number for pagination
 * @property {number} [limit=20] - Items per page
 * @property {number} [minOptionsCount] - Minimum launch options count
 * @property {number} [maxOptionsCount] - Maximum launch options count
 */

/**
 * @typedef {Object} GameResult
 * @property {Array<Object>} games - Array of game objects
 * @property {number} total - Total number of matching games
 * @property {number} totalPages - Total number of pages
 * @property {number} currentPage - Current page number
 * @property {boolean} hasNextPage - Whether more pages exist
 * @property {boolean} hasPrevPage - Whether previous pages exist
 * @property {Object} facets - Available filter options with counts
 */

/**
 * @typedef {Object} SearchSuggestion
 * @property {string} type - Suggestion type ('title', 'developer', 'publisher')
 * @property {string} value - The suggested value
 * @property {string} category - Display category for UI grouping
 */

/**
 * Main function to fetch games with filtering and pagination
 * Supports multiple search parameters and maintains backward compatibility
 * 
 * @async
 * @function fetchGames
 * @param {GameFilter} filters - Filter and pagination parameters
 * @returns {Promise<GameResult>} Promise resolving to games with metadata
 * @throws {Error} When database query fails or invalid parameters provided
 * 
 * @example
 * const result = await fetchGames({
 *   search: 'half life',
 *   developer: 'valve',
 *   page: 1,
 *   limit: 20,
 *   sort: 'title',
 *   order: 'asc'
 * });
 */
export async function fetchGames({
  search = '',
  searchQuery = '',
  genre = '',
  engine = '',
  platform = '',
  developer = '',
  category = '',
  risk = '',
  optionSearch = '',
  options = '',
  year = '',
  releaseYear = '',
  sort = 'title',
  order = 'asc',
  page = 1,
  limit = 20,
  minOptionsCount,
  maxOptionsCount
} = {}) {
  try {
    // Use search or searchQuery (support both frontend conventions)
    const searchTerm = search || searchQuery || '';
    const yearFilter = year || releaseYear || '';
    const genreFilter = genre || '';

    // Launch-option attribute filters (feedback #1): narrow to games that have
    // at least one option matching the chosen category, risk level, and/or a
    // command search (e.g. "-novid" → games that use it).
    const optionCategory = (category || '').trim();
    const optionRisk = (risk || '').trim();
    // Passed through as typed. This used to strip `% , ( )` on the theory that
    // they could corrupt the query, which was never true for this filter — it
    // reaches PostgREST through supabase-js's `.ilike()`, which quotes the
    // value, and hostile input simply fails to match (verified: parentheses,
    // quotes and semicolons all return zero rows rather than an error).
    //
    // Stripping was actively wrong, and rev 15 made it visible. The two
    // highest-reach commands in the catalogue are now stored as
    // `gamemoderun %command%` and `mangohud %command%`, so removing `%` turned
    // a filter that should match 2,108 games into one that matched none. It
    // had already been breaking `WINEDLLOVERRIDES=xaudio2_7=n,b` on the comma.
    // Length is bounded by the Zod schema (max 100).
    const optionCommand = (optionSearch || '').trim();
    const hasOptionAttrFilter = Boolean(optionCategory) || Boolean(optionRisk) || Boolean(optionCommand);

    const offset = (page - 1) * limit;

    // When filtering by option attributes we embed the junction + options as an
    // INNER join so PostgREST filters games down to those with a matching option
    // (count stays a distinct-games count — verified against ground truth). The
    // embedded rows are stripped before returning; the SPA fetches options
    // separately. Without an attribute filter we keep the lean `*` select.
    const selectClause = hasOptionAttrFilter
      ? '*, game_launch_options!inner(public_launch_options!inner(risk_level, categories))'
      : '*';

    // Every query variant below starts from the same filtered base. The
    // featured path needs to run two of them (curated block, then the tail),
    // and a Supabase query builder can only be awaited once.
    const buildFilteredQuery = (countOption) => {
      let q = supabase
        .from('public_games')
        .select(selectClause, countOption ? { count: 'exact' } : undefined);

      q = applySearchFilters(q, {
        searchTerm,
        genre: genreFilter,
        engine,
        platform,
        developer,
        options,
        yearFilter,
        minOptionsCount,
        maxOptionsCount
      });

      return applyOptionAttributeFilter(q, {
        category: optionCategory,
        risk: optionRisk,
        command: optionCommand
      });
    };

    let data;
    let count;

    if (sort === 'featured') {
      ({ data, count } = await fetchFeaturedPage(buildFilteredQuery, { offset, limit }));
    } else {
      let query = buildFilteredQuery(true);
      query = applySorting(query, sort, order);
      query = query.range(offset, offset + limit - 1);

      let result = await query;
      if (result.error?.code === RANGE_NOT_SATISFIABLE) {
        result = { ...(await buildFilteredQuery(true).range(0, 0)), data: [] };
      }
      if (result.error) {
        console.error('Supabase query error:', result.error);
        throw new Error(`Failed to fetch games from database (${dbErrorDetail(result.error)})`, { cause: result.error });
      }
      ({ data, count } = result);
    }

    // Strip the embedded junction/options rows used only for filtering, so the
    // response shape stays identical to the unfiltered case.
    let games = data || [];
    if (hasOptionAttrFilter) {
      games = games.map((row) => {
        const copy = { ...row };
        delete copy.game_launch_options;
        return copy;
      });
    }

    // Stamp on the count the UI should display. `total_options_count` counts
    // links, including ones to options the view hides, so 39 games advertise
    // more than they can render — Team Fortress 2 says 28 and shows 23. The
    // column stays untouched because sorting and filtering are built on it;
    // this only adds the honest number alongside it. Cached, so it is one
    // lookup an hour rather than a query per request.
    games = withDisplayCounts(games, await getPhantomOptionCounts());

    // Deliberately does NOT compute facets. It used to end with
    // `await getFacets(searchTerm)`, which made every listing request pay for
    // the whole filter-dropdown fan-out — seven queries, one of which pages
    // through all 16k junction rows. Nothing ever read the facets off this
    // response (the client fetches /api/games/facets separately on boot), so
    // it was ~2.7s and ~3.9KB spent on a field with no reader. Worse, a search
    // term bypassed the facets cache, so every search paid it in full.
    return {
      games,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
      currentPage: page,
      hasNextPage: page < Math.ceil((count || 0) / limit),
      hasPrevPage: page > 1
    };
  } catch (error) {
    console.error('Error in fetchGames:', error);
    throw error;
  }
}

/**
 * Applies search and filter conditions to Supabase query
 * Handles multi-term search, exact matches, range filters, and special options
 * 
 * @function applySearchFilters
 * @param {Object} query - Supabase query builder instance
 * @param {Object} filters - Filter parameters to apply
 * @param {string} [filters.searchTerm] - Search term for multiple fields
 * @param {string} [filters.genre] - Genre exact match
 * @param {string} [filters.engine] - Engine filter (partial match)
 * @param {string} [filters.platform] - Platform filter
 * @param {string} [filters.developer] - Developer filter (partial match)
 * @param {string} [filters.options] - Special launch options filter
 * @param {string} [filters.yearFilter] - Release year filter
 * @param {number} [filters.minOptionsCount] - Minimum options count
 * @param {number} [filters.maxOptionsCount] - Maximum options count
 * @returns {Object} Modified Supabase query with filters applied
 */
function applySearchFilters(query, filters) {
  const {
    searchTerm,
    engine,
    developer,
    options,
    yearFilter,
    minOptionsCount,
    maxOptionsCount
  } = filters;

  // Multi-field search. Each term must match at least one field, so several
  // words narrow the result rather than widening it. The one- and many-term
  // cases were separate branches doing the same thing; they are one loop now.
  //
  // Terms are sanitised because `.or()` parses its argument as a filter
  // expression — see utils/searchTerms.js. Until they were, a title with a
  // comma in it took the whole request down: "Warhammer 40,000" put a bare
  // `000%` where PostgREST expected a condition and the endpoint answered 500.
  for (const term of toOrFilterTerms(searchTerm)) {
    query = query.or(`title.ilike.%${term}%,developer.ilike.%${term}%,publisher.ilike.%${term}%`);
  }

  // Exact match filters (only apply if the field exists in the database)
  if (developer) query = query.ilike('developer', `%${developer}%`);
  // Engine is an exact match — the value comes from the facet dropdown (a real
  // DB family), and the families are distinct, not spelling variants: a
  // substring match would let "Source" pull in "Source 2" and "Source Engine",
  // and "id Tech" is a family whose games shouldn't merge across versions here.
  if (engine) query = query.eq('engine', engine);
  
  // Handle special launch options filters
  if (options) {
    switch (options) {
      case 'has-options':
        query = query.gt('total_options_count', 0);
        break;
      case 'no-options':
        query = query.eq('total_options_count', 0);
        break;
      case 'many-options':
        query = query.gte('total_options_count', 5);
        break;
      case 'few-options':
        query = query.gte('total_options_count', 1).lte('total_options_count', 4);
        break;
      default:
        // Unknown filter value — fall back to default options-first behavior
        query = query.gt('total_options_count', 0);
        break;
    }
  }

  // Range filters
  if (minOptionsCount !== undefined) {
    query = query.gte('total_options_count', minOptionsCount);
  }
  if (maxOptionsCount !== undefined) {
    query = query.lte('total_options_count', maxOptionsCount);
  }

  // Release year filter — release_date is text, so substring match covers
  // both display format ("Feb 8, 2018") and ISO format ("2018-02-08")
  if (yearFilter) {
    const yearInt = parseInt(yearFilter.trim(), 10);

    if (!isNaN(yearInt) && yearInt >= 1980 && yearInt <= new Date().getFullYear() + 1) {
      query = query.ilike('release_date', `%${yearInt}%`);
    } else {
      // Quoted: this is the raw query value, and a CR/LF in it would
      // otherwise start a log line of its own.
      console.warn(`⚠️ Invalid year filter ignored: ${JSON.stringify(yearFilter)}`);
    }
  }

  return query;
}

/**
 * Applies launch-option attribute filters to an embedded-resource query.
 * Both conditions target the same inner-joined option row, so passing category
 * AND risk means "has an option that is both" — the intuitive reading.
 * Assumes the query was built with the
 * game_launch_options!inner(public_launch_options!inner(...)) embed;
 * a no-op when neither filter is set.
 *
 * @param {Object} query - Supabase query builder with the options embed
 * @param {Object} attrs
 * @param {string} [attrs.category] - Launch-option category (e.g. "Display")
 * @param {string} [attrs.risk] - Risk level: safe | caution | experimental
 * @returns {Object} Modified query
 */
export function applyOptionAttributeFilter(query, { category, risk, command } = {}) {
  // Paths address the embedded resource in fetchGames' select clause, which is
  // public_launch_options — so a filter can never match on a row the catalogue
  // does not publish, and a facet value can never return games we can't back up.
  if (risk) {
    query = query.eq('game_launch_options.public_launch_options.risk_level', risk);
  }
  if (category) {
    // categories is text[]; `contains` matches rows whose array includes the value
    query = query.contains('game_launch_options.public_launch_options.categories', [category]);
  }
  if (command) {
    // Command search (feedback: "search by the actual launch option"): games
    // that have an option whose command matches. Substring so partial/typed
    // queries work; the suggestion dropdown resolves fuzzy intent to a command.
    query = query.ilike('game_launch_options.public_launch_options.command', `%${command}%`);
  }
  return query;
}

/**
 * Fetches one page of the "Featured" ordering.
 *
 * The conceptual result set is the curated lineup (in its hand-picked order)
 * followed by everything else by option count — so pagination has to walk a
 * seam between two differently-ordered blocks. Rather than trying to express
 * that as a single SQL ordering, this runs the curated block as its own small
 * query (capped at the lineup's length, so it is cheap) and slices the page
 * across the boundary.
 *
 * Active filters apply to both blocks, so searching or filtering simply
 * removes featured games that no longer match — the lineup never overrides a
 * user's own query.
 *
 * @async
 * @function fetchFeaturedPage
 * @param {(countOption?: boolean) => Object} buildFilteredQuery - Factory returning a fresh filtered query
 * @param {Object} pagination - Page window
 * @param {number} pagination.offset - Zero-based index of the first row wanted
 * @param {number} pagination.limit - Rows per page
 * @returns {Promise<{data: Array<Object>, count: number}>} Page rows and total match count
 * @throws {Error} When either underlying query fails
 */
async function fetchFeaturedPage(buildFilteredQuery, { offset, limit }) {
  // Block one: the curated lineup, ordered in JS by its editorial position
  // rather than by any database column.
  const featuredResult = await buildFilteredQuery()
    .in('app_id', FEATURED_APP_IDS)
    .limit(FEATURED_APP_IDS.length);

  if (featuredResult.error) {
    console.error('Supabase featured query error:', featuredResult.error);
    throw new Error(`Failed to fetch games from database (${dbErrorDetail(featuredResult.error)})`, { cause: featuredResult.error });
  }

  const featured = (featuredResult.data || [])
    .sort((a, b) => FEATURED_RANK.get(a.app_id) - FEATURED_RANK.get(b.app_id));

  const pageFeatured = featured.slice(offset, offset + limit);
  const remaining = limit - pageFeatured.length;

  // Block two: everything else, by option count. Once the curated block is
  // exhausted the offset continues into this block, so subtract the rows the
  // lineup already consumed. `app_id` breaks ties for stable pagination —
  // without it, equal option counts can reshuffle between page requests and
  // drop or repeat a row.
  const buildTail = () => buildFilteredQuery(true)
    .not('app_id', 'in', FEATURED_ID_LIST)
    .order('total_options_count', { ascending: false, nullsFirst: false })
    .order('app_id', { ascending: true });

  const tailOffset = Math.max(0, offset - featured.length);
  // When the page is already full we still need the tail's total for the
  // pagination footer, so ask for the narrowest possible window rather than
  // skipping the query.
  let tailResult = remaining > 0
    ? await buildTail().range(tailOffset, tailOffset + remaining - 1)
    : await buildTail().range(0, 0);

  if (tailResult.error?.code === RANGE_NOT_SATISFIABLE) {
    tailResult = { ...(await buildTail().range(0, 0)), data: [] };
  }

  if (tailResult.error) {
    console.error('Supabase query error:', tailResult.error);
    throw new Error(`Failed to fetch games from database (${dbErrorDetail(tailResult.error)})`, { cause: tailResult.error });
  }

  return {
    data: remaining > 0 ? [...pageFeatured, ...(tailResult.data || [])] : pageFeatured,
    count: featured.length + (tailResult.count || 0)
  };
}

/**
 * Applies sorting to query with field validation and mapping
 * Maps frontend sort field names to database column names
 *
 * @function applySorting
 * @param {Object} query - Supabase query builder instance
 * @param {string} sort - Sort field name from frontend
 * @param {string} order - Sort order ('asc' or 'desc')
 * @returns {Object} Query with sorting applied
 */
function applySorting(query, sort, order) {
  const ascending = order === 'asc';
  const validSortFields = ['title', 'release_date', 'developer', 'publisher', 'total_options_count', 'created_at'];
  
  // Map frontend sort values to backend fields
  let sortField = sort;
  switch (sort) {
    case 'name':
      sortField = 'title';
      break;
    case 'year':
      sortField = 'release_date';
      break;
    case 'options':
      sortField = 'total_options_count';
      break;
    case 'relevance':
      // For relevance, we use title, but could implement more complex scoring
      sortField = 'title';
      break;
  }
  
  if (validSortFields.includes(sortField)) {
    // nullsFirst:false keeps missing values (e.g. blank release dates) at the end
    // regardless of sort direction
    query = query.order(sortField, { ascending, nullsFirst: false });
  } else {
    // Default sort
    query = query.order('title', { ascending: true });
  }

  return query;
}

/**
 * Provides intelligent search suggestions for autocomplete functionality
 * Searches across game titles, developers, and publishers with deduplication
 * 
 * @async
 * @function getSearchSuggestions
 * @param {string} query - Search query (minimum 2 characters)
 * @param {number} [limit=10] - Maximum number of suggestions to return
 * @returns {Promise<SearchSuggestion[]>} Array of categorized search suggestions
 * @throws {Error} When database query fails
 * 
 * @example
 * const suggestions = await getSearchSuggestions('half', 5);
 * // Returns: [
 * //   { type: 'title', value: 'Half-Life', category: 'Games' },
 * //   { type: 'developer', value: 'Valve Corporation', category: 'Developers' }
 * // ]
 */
export async function getSearchSuggestions(query, limit = 10) {
  try {
    if (!query || query.length < 2) return [];

    // Same rule the other or-filter paths use, defined once in utils/searchTerms.js.
    const safe = sanitizeOrFilterValue(query);
    if (!safe) return [];

    const rows = await fetchSuggestionRows(query, safe, limit);

    // Keyed on the normalised form, not the raw string. Keying on the raw title
    // made the dropdown show the same game twice whenever two rows differed only
    // in trailing whitespace, a trademark sign or a doubled space — which is a
    // real shape in this catalogue, not a hypothetical (slop-scraper rev 17
    // fixed one such title, 'SaGa Emerald Beyond '). Measured against the
    // published catalogue: 1 title pair, 17 developer groups, 12 publisher
    // groups. Which spelling survives is decided below, deterministically —
    // never by which row the database happened to return first.
    const suggestions = new Map();
    const queryLower = query.toLowerCase();

    // Keyed WITHOUT the type, so 'NetEase Games' cannot appear once under
    // Developers and again under Publishers. That is only correct because
    // picking any of the three does the same thing — selectSuggestion sets the
    // search box to the value and runs a text search; it does not apply a typed
    // filter. Two rows that run an identical search are one row with two
    // headings above it. If suggestion selection ever becomes type-aware, this
    // key has to grow the type back.
    const addSuggestion = (type, value, category) => {
      // `type` comes from a database function, so an unrecognised value is a
      // schema change rather than a typo. Dropping the row beats rendering a
      // group heading that reads "undefined".
      if (!category) return;
      // No raw-substring re-check here. It used to guard against the or-filter
      // returning a row that matched on a DIFFERENT column than the one being
      // read, but it now rejects the very rows this exists to surface —
      // 'F.E.A.R.' does not contain the substring 'fear'. Deciding what matched
      // is the query's job, in both the RPC and the fallback below.
      if (!value) return;
      const key = dedupeKey(value);
      const existing = suggestions.get(key);
      // A title is the likeliest intent, then the developer, then the
      // publisher. Resolved by rank rather than by arrival so the surviving
      // heading does not depend on which database row came back first.
      if (existing && TYPE_RANK[existing.type] <= TYPE_RANK[type]) return;
      // Emitted trimmed, so which of several stored spellings arrived first
      // stops mattering. Two live publisher rows read 'NetEase Games ' and
      // ' 505 Games'; whitespace is invisible in the dropdown, so a padded
      // survivor looks identical to a clean one and behaves differently. It is
      // never worse to send the trimmed form — every downstream use is a
      // substring match, and trimming can only widen what it reaches.
      suggestions.set(key, { type, value: value.trim(), category });
    };

    rows.forEach((row) => {
      addSuggestion(row.kind, row.value, CATEGORY_FOR_KIND[row.kind]);
    });

    const gameSuggestions = Array.from(suggestions.values()).slice(0, limit);

    // Launch-option matches — the discovery path. Match on the command AND the
    // description, so someone who doesn't know the flag can type what they want
    // ("skip intro", "vsync") and still find `-novid`, etc.
    // Orphan options (0 linked games) would yield 0 results if picked, so they
    // don't belong in suggestions. public_launch_options already excludes them —
    // "linked to ≥1 game" is one of the two conditions it enforces — and the
    // `!inner` join keeps that true independently of the view's definition. Both
    // are dynamic: an option becomes searchable again on its own the moment a
    // game is added with it. Embedded rows are capped at 1 (existence is all we
    // need).
    const { data: optData, error: optError } = await supabase
      .from('public_launch_options')
      .select('command, description, game_launch_options!inner(game_app_id)')
      .or(`command.ilike.%${safe}%,description.ilike.%${safe}%`)
      .limit(1, { referencedTable: 'game_launch_options' })
      .limit(12);
    // The option half fails soft: the game suggestions are still worth
    // showing. But the list is then incomplete, so it is flagged and the
    // controller does not cache it.
    if (optError) console.error('Error fetching option suggestions:', optError);

    const optionSuggestions = [];
    const seenCmd = new Set();
    (optData || []).forEach((o) => {
      if (!o.command || seenCmd.has(o.command)) return;
      seenCmd.add(o.command);
      optionSuggestions.push({
        type: 'option',
        value: o.command,
        description: o.description || '',
        category: 'Launch options'
      });
    });
    // Command matches are the strongest signal — surface those first.
    optionSuggestions.sort((a, b) => {
      const aCmd = a.value.toLowerCase().includes(queryLower) ? 0 : 1;
      const bCmd = b.value.toLowerCase().includes(queryLower) ? 0 : 1;
      return aCmd - bCmd;
    });

    const exactSuggestions = [...gameSuggestions, ...optionSuggestions.slice(0, 6)];

    // Everything above is an ilike match — a substring the user actually typed,
    // so it is never a guess. Only when that finds nothing at all is it worth
    // guessing, and only then is a wrong guess cheaper than an empty dropdown:
    // an empty dropdown cannot tell "you misspelled it" from "we don't have it".
    //
    // The ordering is the whole design. Running fuzzy alongside the exact pass
    // is how these features become annoying — approximate matches crowd out the
    // literal one the user was typing toward. As a fallback it can only ever
    // appear in place of nothing.
    const result = exactSuggestions.length === 0
      ? await getFuzzyTitleSuggestions(query)
      : exactSuggestions;
    return optError ? Object.assign(result, { degraded: true }) : result;
  } catch (error) {
    // Rethrown, never turned into []: the controller caches what this returns,
    // and an empty list cached for an hour reads as "no such game".
    console.error('Error in getSearchSuggestions:', error);
    throw error;
  }
}

/**
 * The typeahead's primary pass: names that literally match what was typed.
 *
 * Runs through the `game_suggestions` Postgres function rather than a PostgREST
 * `.or(...ilike...)`, for one reason — a title arm that ignores punctuation.
 * `ilike '%fear%'` cannot reach `F.E.A.R.`, and because it DOES reach three
 * other games the fuzzy fallback stays quiet and the title stays unfindable.
 * Matching the punctuation-stripped title, anchored to its start, reaches it
 * without dragging in the word-boundary junk that an unanchored match brings
 * ('art' finding 'War Thunder'). Measured before it was written; the reasoning
 * and the numbers are in docs/schema-snapshot.sql beside the function.
 *
 * A second benefit of moving it into SQL: the RPC takes the raw query as a
 * bound parameter, so it needs none of the or-filter sanitising the fallback
 * still does. `.or()` parses its argument as a filter expression; an RPC
 * argument is just a value.
 *
 * FALLS BACK RATHER THAN FAILING
 *
 * Same contract as the fuzzy tier: the function is a hand-applied migration, so
 * until it exists PostgREST answers PGRST202 and this drops to the exact
 * PostgREST query it replaced. The typeahead then behaves as it did before —
 * F.E.A.R. is unreachable again, and nothing else changes. That is what makes
 * the deploy safe to land before the migration.
 *
 * @param {string} query - Raw search text, as typed
 * @param {string} safe - The same text, sanitised for or-filter grammar
 * @param {number} limit
 * @returns {Promise<Array<{value: string, kind: string}>>}
 */
async function fetchSuggestionRows(query, safe, limit) {
  const { data, error } = await supabase.rpc('game_suggestions', {
    q: query,
    // Over-fetch: the caller folds case, punctuation and padding together, so
    // some of these rows are about to collapse into each other.
    lim: limit * 3
  });

  if (!error) return data || [];

  // Only "no such function" falls back. Any other error throws, so the
  // controller answers an uncached empty list instead of caching this one.
  if (error.code !== 'PGRST202') {
    throw new Error(`game_suggestions: ${error.message}`);
  }

  const { data: games, error: fallbackError } = await supabase
    .from('public_games')
    .select('title, developer, publisher')
    .or(`title.ilike.%${safe}%,developer.ilike.%${safe}%,publisher.ilike.%${safe}%`)
    .limit(limit * 3);

  if (fallbackError) {
    throw new Error(`suggestion fallback: ${fallbackError.message}`);
  }

  // The or-filter returns a row if ANY of the three columns matched, so each
  // column has to be re-checked to know which one to offer.
  const needle = query.toLowerCase();
  const rows = [];
  for (const game of games || []) {
    for (const kind of ['title', 'developer', 'publisher']) {
      const value = game[kind];
      if (value && value.toLowerCase().includes(needle)) rows.push({ value, kind });
    }
  }
  return rows;
}

/**
 * Last-resort typeahead tier: titles that are close to what was typed, for when
 * nothing matches it literally.
 *
 * The matching itself is one Postgres function, `fuzzy_game_titles`, whose
 * definition lives in docs/schema-snapshot.sql. It ORs two arms together — a
 * trigram word similarity, which absorbs a typo in one word of a long title,
 * and an edit distance, which catches the transpositions trigrams are blind to.
 * Doing it in SQL rather than JS keeps the catalogue out of this process's
 * memory, which matters on a serverless function that pays a cold start for
 * every megabyte it wants resident.
 *
 * It used to carry a third arm, a punctuation-insensitive substring. That match
 * moved into `fetchSuggestionRows` above, where it belongs: `stalker` reaching
 * S.T.A.L.K.E.R. is not a guess about a typo, it is a match, and it should not
 * have depended on the literal search happening to fail first.
 *
 * NEVER THROWS, AND DEGRADES TO NOTHING
 *
 * The function is a migration that has to be applied to the database by hand.
 * Until it is — and on any deploy that reaches a database where it is not —
 * PostgREST answers PGRST202, and the honest response to that is the same as
 * the response to "no close matches": an empty list. The site then behaves
 * exactly as it did before this tier existed, rather than erroring on a
 * keystroke. That is also what makes the migration safe to apply after the
 * deploy rather than in lockstep with it.
 *
 * @param {string} query
 * @returns {Promise<SearchSuggestion[]>} Empty when nothing is close enough
 */
async function getFuzzyTitleSuggestions(query) {
  const { data, error } = await supabase.rpc('fuzzy_game_titles', {
    q: query,
    lim: FUZZY_SUGGESTION_LIMIT
  });

  if (error) {
    // PGRST202 is "no such function": the expected state before the migration
    // is applied, so it means "no fuzzy tier", not a failure. Anything else
    // throws, so a failed read is never cached as "no matches".
    if (error.code !== 'PGRST202') {
      throw new Error(`fuzzy_game_titles: ${error.message}`);
    }
    return [];
  }

  return (data || []).map((row) => ({
    type: 'title',
    value: row.title,
    // The category doubles as the dropdown's group heading, so this string is
    // what tells the user these are guesses rather than matches.
    category: 'Did you mean…?',
    fuzzy: true
  }));
}

/**
 * Catalog totals for the /how-it-works figures line: how many games, how many
 * distinct options, and when the newest option landed.
 *
 * `lastUpdated` is the one that earns its place — it makes the "runs on demand,
 * arrives in batches" claim on that page checkable instead of a promise.
 *
 * Counts come from `public_launch_options`, not the `launch_options` table. The
 * view is the set the project is willing to stand behind; the raw table also
 * holds rows that are unlinked or unsourced, most of which no user can navigate
 * to. Publishing the table count would advertise a catalog larger than the one
 * you can actually search, on the very page that promises the opposite. The
 * figure is deliberately the conservative one.
 *
 * Note the rest of the service still reads the raw table (suggestions, facets,
 * game pages). Migrating those is a separate job with product implications —
 * this is only the published headline number.
 *
 * Never throws. The figures line is a nice-to-have on an otherwise static page,
 * so a database hiccup returns nulls and the caller omits the line rather than
 * failing the page.
 *
 * @returns {Promise<{games: number|null, options: number|null, lastUpdated: string|null}>}
 */
/**
 * The option vocabulary, sorted by reach and bucketed into grain sizes, for the
 * /catalog page.
 *
 * WHY REACH IS COUNTED THIS WAY
 *
 * The obvious query — count every `game_launch_options` row per option — counts
 * links to games the site will not show. Six games are hidden as duplicates of
 * another App ID, and their 33 links belong to the surviving row as well, so a
 * naive count credits those options twice and the page advertises reach into
 * games nobody can open. The correction is one extra pair of small queries:
 * find the hidden App IDs, count their links, subtract.
 *
 * It is a 0.2% difference and it is still worth making. This project's whole
 * position is that it does not publish figures it cannot stand behind, and a
 * page whose entire subject is the shape of the catalogue is the worst place to
 * relax that.
 *
 * WHY NOT total_options_count
 *
 * That column counts links per GAME, not games per OPTION, and it counts rows
 * the views hide (see optionCounts.js). It answers a different question.
 *
 * NEVER THROWS
 *
 * The page is a nice-to-have. A database hiccup returns an empty result and the
 * caller renders the page without the bed rather than failing the request.
 * Any read that failed, whole or in part, sets `degraded`: such a result is
 * not cached here, and the caller must not let the edge hold it either.
 *
 * `games` is every published game, the number a search runs over.
 * `gamesWithOptions` is the ones that have an option to show, and is null when
 * it could not be counted: 38% of published games have none (rev 24), so the
 * first must never stand in for the second.
 *
 * @returns {Promise<{tiers: Array, options: number, games: number, gamesWithOptions: number|null, links: number, singletons: number}>}
 */
export async function getCatalogGrain() {
  try {
    return await sharedCached(_grainCache, GRAIN_TTL_MS, computeCatalogGrain, {
      keep: (grain) => !grain.degraded,
    });
  } catch (error) {
    console.error('Error in getCatalogGrain:', error);
    return { tiers: [], options: 0, games: 0, gamesWithOptions: null, links: 0, singletons: 0, degraded: true };
  }
}

async function computeCatalogGrain() {
  // A fallback below used to stand in silently for a failed read, and the
  // result was then cached here for six hours and at the edge for a day.
  let degraded = false;
  // Every read here is paged. The options were one `.limit(2000)` read, but
  // the server lowers any limit to its 1,000-row cap, so the 1,001st option
  // would have vanished from the page in silence (620 on 2026-11-14).
  const [options, hiddenIds, games, gamesWithOptions] = await Promise.all([
    // One embedded aggregate rather than paging 19k junction rows.
    fetchAllRows((from, to) => supabase
      .from('public_launch_options')
      .select('id, command, game_launch_options(count)')
      .order('id', { ascending: true })
      .range(from, to)),
    // Hidden duplicates, whose links are discounted below. As before, if
    // they cannot be listed, nothing is discounted.
    fetchAllRows((from, to) => supabase
      .from('games')
      .select('app_id')
      .not('duplicate_of', 'is', null)
      .order('app_id', { ascending: true })
      .range(from, to))
      .then((dupes) => dupes.map((g) => g.app_id), () => { degraded = true; return []; }),
    supabase.from('public_games').select('*', { count: 'exact', head: true }),
    countGamesWithOptions(),
  ]);

  let penalty = new Map();
  if (hiddenIds.length) {
    const hiddenLinks = await fetchAllRows((from, to) => supabase
      .from('game_launch_options')
      .select('launch_option_id')
      .in('game_app_id', hiddenIds)
      .order('game_app_id', { ascending: true })
      .order('launch_option_id', { ascending: true })
      .range(from, to))
      .catch(() => { degraded = true; return []; });
    penalty = hiddenLinks.reduce((m, l) => {
      m.set(l.launch_option_id, (m.get(l.launch_option_id) || 0) + 1);
      return m;
    }, new Map());
  }

  const rows = options
    .map((r) => ({
      command: r.command,
      reach: (r.game_launch_options?.[0]?.count ?? 0) - (penalty.get(r.id) || 0),
    }))
    // An option linked only to hidden games has no reach the site can show.
    .filter((r) => r.command && r.reach > 0)
    .sort((a, b) => b.reach - a.reach || a.command.localeCompare(b.command));

  const tiers = groupIntoTiers(rows);

  if (games.error || gamesWithOptions == null) degraded = true;

  return {
    tiers,
    options: rows.length,
    games: games.error ? 0 : (games.count || 0),
    gamesWithOptions,
    links: rows.reduce((sum, r) => sum + r.reach, 0),
    singletons: rows.filter((r) => r.reach === 1).length,
    degraded,
  };
}

/**
 * The /how-it-works figures. Never throws: a failed count comes back null and
 * sets `degraded`, which keeps the result out of this cache and tells the
 * caller not to let the edge hold the page.
 *
 * @returns {Promise<{games: number|null, options: number|null, lastUpdated: string|null, degraded: boolean}>}
 */
export async function getCatalogStats() {
  try {
    return await sharedCached(_statsCache, STATS_TTL_MS, computeCatalogStats, {
      keep: (stats) => !stats.degraded,
    });
  } catch (error) {
    console.error('Error in getCatalogStats:', error);
    return { games: null, options: null, lastUpdated: null, degraded: true };
  }
}

async function computeCatalogStats() {
  const [games, options, newest] = await Promise.all([
    supabase.from('public_games').select('*', { count: 'exact', head: true }),
    supabase.from('public_launch_options').select('*', { count: 'exact', head: true }),
    supabase.from('public_launch_options')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    games: games.error ? null : games.count,
    options: options.error ? null : options.count,
    lastUpdated: newest.error ? null : (newest.data?.created_at ?? null),
    degraded: Boolean(games.error || options.error || newest.error),
  };
}

/**
 * The published games on one engine that have an option to show, by title.
 * Paged, because Unity alone is 696 games and growing toward the 1000-row cap.
 *
 * @param {string} engine
 * @param {Map<number, number>} phantoms - from getPhantomOptionCounts
 * @returns {Promise<Array<{app_id:number, title:string, display_options_count:number}>>}
 */
async function fetchEngineGames(engine, phantoms) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('public_games')
      .select('app_id, title, total_options_count')
      .eq('engine', engine)
      .gt('total_options_count', 0)
      .order('app_id', { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(`fetchEngineGames(${engine}): ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return withDisplayCounts(rows, phantoms)
    .filter((g) => g.display_options_count > 0)
    .sort((a, b) => a.title.localeCompare(b.title) || a.app_id - b.app_id);
}

/**
 * Everything the /engine/:slug pages, the guide and the sitemap need to know
 * about engine hubs. utils/engineHubs.js explains which engines qualify.
 *
 * Each hub's options are the published rows whose `engine_compatibility` names
 * it, ordered by how many games carry them, so the engine-wide flags lead and
 * the ones documented for a single game follow. That count only orders the
 * list; it is never printed, because it includes links the engine rule made to
 * games on other engines.
 *
 * THROWS rather than returning an empty index. An empty index means "no hubs",
 * which a hub page would answer with a 404 and the sitemap with an omission —
 * the wrong answer to a database hiccup. Callers choose how to degrade, and a
 * failed read is never cached.
 *
 * @returns {Promise<{
 *   hubs: Array<{engine:string, slug:string, flags:number, games:number, indexable:boolean}>,
 *   optionsByEngine: Map<string, Array<Object>>,
 *   gamesByEngine: Map<string, Array<Object>>
 * }>}
 */
export async function getEngineHubIndex() {
  return sharedCached(_hubsCache, GRAIN_TTL_MS, computeEngineHubIndex);
}

async function computeEngineHubIndex() {
  // `{}` is how the column stores "names no engine", and 459 of 586 published
  // rows say exactly that, so filtering here keeps this to one short page.
  const options = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('public_launch_options')
      .select(`${OPTION_CARD_COLUMNS}, game_launch_options(count)`)
      .neq('engine_compatibility', '{}')
      .order('id', { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(`getEngineHubIndex: ${error.message}`);
    options.push(...data);
    if (data.length < 1000) break;
  }

  const flagCounts = countEngineFlags(options);
  const engines = [...flagCounts.keys()];
  const phantoms = await getPhantomOptionCounts();
  // Thrown, so nothing here is cached: every hub prints its game counts.
  if (phantoms.degraded) throw new Error('getEngineHubIndex: phantom counts unavailable');
  const lists = await Promise.all(engines.map((engine) => fetchEngineGames(engine, phantoms)));

  const gamesByEngine = new Map(engines.map((engine, i) => [engine, lists[i]]));
  const hubs = selectHubs(flagCounts, new Map(engines.map((engine, i) => [engine, lists[i].length])));

  const reach = (o) => o.game_launch_options?.[0]?.count ?? 0;
  const optionsByEngine = new Map(hubs.map((hub) => [
    hub.engine,
    options
      .filter((o) => (o.engine_compatibility || []).includes(hub.engine))
      .sort((a, b) => reach(b) - reach(a) || a.command.localeCompare(b.command)),
  ]));

  return { hubs, optionsByEngine, gamesByEngine };
}

/**
 * The data behind /steam-launch-options: the example options its prose points
 * at, and the featured games it links to.
 *
 * Examples are looked up by command so their text, source and dates are always
 * the catalogue's own, never a copy that drifts from it. A command that leaves
 * the catalogue simply drops out of the page.
 *
 * Never throws; a failure returns empty lists and the page renders without them.
 *
 * @param {string[]} commands
 * @returns {Promise<{options: Map<string, Object>, featured: Array<Object>}>}
 */
export async function getGuideData(commands) {
  try {
    return await sharedCached(_guideCache, GRAIN_TTL_MS, () => computeGuideData(commands), {
      key: commands.join('\n'),
    });
  } catch (error) {
    console.error('Error in getGuideData:', error);
    return { options: new Map(), featured: [] };
  }
}

const _exampleCache = { key: '', data: null, expiresAt: 0 };

/**
 * Published options by command, for a page that shows a few by name (How It
 * Works' annotated example). Never throws: a failed read is an empty map
 * flagged `degraded`, so the page renders without the example and is not held.
 *
 * @param {string[]} commands
 * @returns {Promise<{options: Map<string, Object>, degraded: boolean}>}
 */
export async function getOptionsByCommand(commands) {
  try {
    const options = await sharedCached(_exampleCache, GRAIN_TTL_MS, async () => {
      const { data, error } = await supabase
        .from('public_launch_options').select(OPTION_CARD_COLUMNS).in('command', commands);
      if (error) throw new Error(`options by command: ${error.message}`);
      return new Map(data.map((o) => [o.command, o]));
    }, { key: commands.join('\n') });
    return { options, degraded: false };
  } catch (error) {
    console.error('Error in getOptionsByCommand:', error);
    return { options: new Map(), degraded: true };
  }
}

async function computeGuideData(commands) {
  const [opts, games, phantoms] = await Promise.all([
    supabase.from('public_launch_options').select(OPTION_CARD_COLUMNS).in('command', commands),
    supabase
      .from('public_games')
      .select('app_id, title, total_options_count')
      .in('app_id', FEATURED_APP_IDS)
      .gt('total_options_count', 0),
    getPhantomOptionCounts(),
  ]);

  if (opts.error || games.error) {
    throw new Error(`guide data: ${(opts.error || games.error).message}`);
  }
  // The featured games print their option counts.
  if (phantoms.degraded) throw new Error('guide data: phantom counts unavailable');

  return {
    options: new Map(opts.data.map((o) => [o.command, o])),
    featured: withDisplayCounts(games.data, phantoms)
      .filter((g) => g.display_options_count > 0)
      .sort((a, b) => FEATURED_RANK.get(a.app_id) - FEATURED_RANK.get(b.app_id)),
  };
}

/**
 * Retrieves filter facets for dynamic UI generation
 * Provides available filter options with occurrence counts
 *
 * @async
 * @function getFacets
 * @param {string} [searchQuery=''] - Optional search context for filtering facets
 * @returns {Promise<Object>} Object containing arrays of available filter options
 * @property {Array} developers - Available developers with counts
 * @property {Array} engines - Available engines with counts
 * @property {Array} publishers - Available publishers with counts
 * @property {Array} genres - Available genres (empty in current schema)
 * @property {Array} platforms - Available platforms (empty in current schema)
 * @property {Array} optionsRanges - Launch options count ranges
 * @property {Array} releaseYears - Available release years
 * @throws {Error} When any of the database queries behind it fails. A facet
 *   list with a hole in it is indistinguishable from a real one, and this
 *   response is cached in process and at the edge: on 2026-11-13 a stalled
 *   database produced 200s with empty dropdowns that the CDN then kept serving.
 *   Failing whole means nothing wrong is cached and the client falls back.
 */
export async function getFacets(searchQuery = '') {
  // Only the unfiltered facets are cached: they are what every first load asks
  // for, and the filter dropdowns.
  return searchQuery
    ? computeFacets(searchQuery)
    : sharedCached(_facetsCache, FACETS_TTL_MS, () => computeFacets(''));
}

async function computeFacets(searchQuery) {
  try {
    const facetPromises = [
      getFacetValues('developer', searchQuery),
      getFacetValues('engine', searchQuery),
      getFacetValues('publisher', searchQuery),
      getOptionsCountRanges(),
      getReleaseYears(searchQuery),
      getOptionAttributeFacets(),
      getPopularOptions()
    ];

    const [developers, engines, publishers, optionsRanges, releaseYears, optionAttrs, popularOptions] = await Promise.all(facetPromises);

    const result = {
      developers: developers || [],
      engines: engines || [],
      publishers: publishers || [],
      genres: [],
      platforms: [],
      optionsRanges: optionsRanges || [],
      releaseYears: releaseYears || [],
      categories: optionAttrs?.categories || [],
      riskLevels: optionAttrs?.riskLevels || [],
      popularOptions: popularOptions || []
    };

    return result;
  } catch (error) {
    // The helper that failed has already logged the detail.
    throw new Error('Failed to fetch facets from database', { cause: error });
  }
}

/**
 * Most-used launch options across the catalog (by number of games), for the
 * "browse without knowing the flag" list shown when the search box is focused
 * but empty. Cached with the rest of the facets.
 *
 * @param {number} [topN=8]
 * @returns {Promise<Array<{command:string, description:string, count:number}>>}
 */
/**
 * Links that point at an option `public_launch_options` will not return, keyed
 * by game. Subtracting these turns "what the catalogue holds" into "what the
 * page can show" — see utils/optionCounts.js for why the column itself is fine.
 *
 * A left join with the embedded side constrained to null asks the database for
 * exactly the junction rows whose option the view drops — 55 rows today. The
 * alternative was to list every stored option id, list every published one and
 * diff them in JS, which meant reading the `launch_options` base table and
 * moving about a thousand ids to find fifty-five links. This touches only the
 * junction table and the view, so nothing here reads around the view at all.
 *
 * Fails soft. If this errors the map comes back empty, every count falls
 * through to `total_options_count`, and the site behaves exactly as it did
 * before this existed.
 *
 * @returns {Promise<Map<number, number>>}
 */
async function getPhantomOptionCounts() {
  try {
    return await sharedCached(_phantomCache, PHANTOM_TTL_MS, computePhantomOptionCounts);
  } catch (error) {
    console.error('Error in getPhantomOptionCounts:', error);
    // Still fails soft, but flagged: a count computed without it can overstate,
    // so a page that prints one (/catalog, the engine hubs, the guide) must
    // not be cached on the strength of it.
    return Object.assign(new Map(), { degraded: true });
  }
}

async function computePhantomOptionCounts() {
  // Paged: 28 rows on 2026-11-14, but one upstream decision to withhold a
  // few widely linked options would put this past the row cap at once. A
  // failure lands in the catch below and fails soft, as described above.
  const data = await fetchAllRows((from, to) => supabase
    .from('game_launch_options')
    .select('game_app_id, public_launch_options!left(id)')
    .is('public_launch_options', null)
    .order('game_app_id', { ascending: true })
    .order('launch_option_id', { ascending: true })
    .range(from, to));

  return buildPhantomMap(data);
}

/**
 * How many published games have at least one option the site can show.
 *
 * A head count of `total_options_count > 0`, less the games whose every link
 * points at a hidden option. Those are few (the phantom map is a few dozen
 * rows), so their counts are fetched by id rather than paging the catalogue.
 *
 * @returns {Promise<number|null>} null if it could not be counted
 */
async function countGamesWithOptions() {
  try {
    const [linked, phantoms] = await Promise.all([
      supabase
        .from('public_games')
        .select('*', { count: 'exact', head: true })
        .gt('total_options_count', 0),
      getPhantomOptionCounts(),
    ]);
    if (linked.error || linked.count == null || phantoms.degraded) return null;

    const ids = [...phantoms.keys()];
    if (!ids.length) return linked.count;

    // A throw lands in the catch below, which answers null as an error did.
    const data = await fetchAllRows((from, to) => supabase
      .from('public_games')
      .select('app_id, total_options_count')
      .in('app_id', ids)
      .gt('total_options_count', 0)
      .order('app_id', { ascending: true })
      .range(from, to));

    const emptied = withDisplayCounts(data, phantoms)
      .filter((g) => g.display_options_count === 0).length;
    return linked.count - emptied;
  } catch (error) {
    console.error('Error in countGamesWithOptions:', error);
    return null;
  }
}

async function getPopularOptions(topN = 24) {
  try {
    // Each game_launch_options row is a unique (game, option) link, so the
    // number of junction rows per option == the number of games using it.
    //
    // PostgREST returns that count per row as an embedded resource, which makes
    // this a single ~170ms query over 421 published options. It used to page
    // through the junction table instead — all 16k rows in 17 sequential
    // round trips, ~2.4s — to compute a list of eight. Server-side GROUP BY is
    // not available (this instance rejects aggregate functions), but the
    // embedded count is a different feature and is allowed.
    //
    // Ordering happens here rather than in the query: `order` on a referenced
    // table's count is accepted and then quietly ignored, so relying on it
    // would return eight arbitrary options. 421 rows is nothing to sort.
    //
    // Paged so the ranking always sees every option (620 on 2026-11-14: one
    // page). The order on `id` is what keeps the pages from overlapping; the
    // ranking itself still happens in JS.
    const data = await fetchAllRows((from, to) => supabase
      .from('public_launch_options')
      .select('command, description, game_launch_options(count)')
      .order('id', { ascending: true })
      .range(from, to));

    // How many games there are, so "too broad" can be a proportion rather than
    // a magic number that rots as the catalogue grows.
    const { count: totalGames, error: countError } = await supabase
      .from('public_games')
      .select('app_id', { count: 'exact', head: true });

    if (countError) throw queryFailed('popular options game count', countError);

    // Selection and ordering live in utils/optionRanking.js, which explains why
    // popularity is the wrong sort here and is unit-tested against the real
    // shape of this catalogue.
    return rankBrowsableOptions(
      (data || []).map((row) => ({
        command: row.command,
        description: row.description || '',
        count: row.game_launch_options?.[0]?.count ?? 0,
      })),
      totalGames,
      topN
    );
  } catch (error) {
    console.error('Error in getPopularOptions:', error);
    throw error;
  }
}

/**
 * Get the launch-option attribute facets that drive the category and risk
 * filters (feedback #1). Reads public_launch_options, paged (620 rows on
 * 2026-11-14, so one page, but the table only grows), and aggregates in JS —
 * reading the table instead would let a chip offer
 * a value only unpublished rows carry, which returns nothing when picked.
 * Counts are per-option (how many options
 * carry the value), used only to order the dropdowns — the filtered results are
 * games, so counts are not surfaced as game totals in the UI.
 *
 * @returns {Promise<{categories: Array<{value:string,count:number}>, riskLevels: Array<{value:string,count:number}>}>}
 */
async function getOptionAttributeFacets() {
  try {
    const data = await fetchAllRows((from, to) => supabase
      .from('public_launch_options')
      .select('risk_level, categories')
      .order('id', { ascending: true })
      .range(from, to));

    const catCounts = {};
    const riskCounts = {};
    (data || []).forEach((o) => {
      if (o.risk_level) riskCounts[o.risk_level] = (riskCounts[o.risk_level] || 0) + 1;
      if (Array.isArray(o.categories)) {
        o.categories.forEach((c) => {
          // "Uncategorized" isn't a useful filter choice — omit it
          if (c && c !== 'Uncategorized') catCounts[c] = (catCounts[c] || 0) + 1;
        });
      }
    });

    const categories = Object.entries(catCounts)
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count);

    const riskOrder = { safe: 0, caution: 1, experimental: 2 };
    const riskLevels = Object.entries(riskCounts)
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => (riskOrder[a.value] ?? 9) - (riskOrder[b.value] ?? 9));

    return { categories, riskLevels };
  } catch (error) {
    console.error('Error in getOptionAttributeFacets:', error);
    throw error;
  }
}

/**
 * Turn a Supabase `{ error }` into something to throw. The message keeps only
 * the first line, capped: when the database is unreachable the "message" is an
 * entire Cloudflare error page.
 *
 * @param {string} what - which read failed
 * @param {{message?: string, code?: string}} error - as returned by supabase-js
 * @returns {Error}
 */
function queryFailed(what, error) {
  const detail = String(error?.message || 'unknown error').split('\n')[0].slice(0, 160);
  return new Error(`${what} failed: ${error?.code ? `${error.code} ` : ''}${detail}`);
}

/**
 * Fetch every row matching a query, paging past Supabase's row cap.
 * Counting rows without this silently undercounts once a table exceeds it.
 *
 * Use it for any read whose size grows with the catalogue, even one far under
 * the cap today. If all you need is a count, a `{ count: 'exact', head: true }`
 * query moves no rows at all. The query must `.order()` on a unique key, or
 * pages can overlap and skip. A read that forgets all this fails loudly
 * through the row-cap guard (utils/rowCap.js) rather than coming back short.
 *
 * @param {Function} buildQuery - (from, to) => Supabase query for that range
 * @returns {Promise<Array>} all matching rows
 * @throws {Error} When any page fails. It used to stop and return the pages it
 *   had, which made a count taken during a database stall look like a smaller
 *   catalogue instead of an error.
 */
async function fetchAllRows(buildQuery) {
  const PAGE = MAX_ROWS;
  let from = 0;
  const all = [];

  while (true) {
    const { data, error } = await buildQuery(from, from + PAGE - 1);
    if (error) throw queryFailed(`paged fetch (rows from ${from})`, error);
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < PAGE) break;
    from += PAGE;
  }

  return all;
}

/**
 * Get unique values for a specific field with occurrence counts
 */
async function getFacetValues(field, searchQuery = '') {
  try {
    // Counts cover every published game, matching the default view
    const data = await fetchAllRows((from, to) => {
      let query = supabase
        .from('public_games')
        .select(field);

      // Apply search filter if provided
      for (const term of toOrFilterTerms(searchQuery)) {
        query = query.or(`title.ilike.%${term}%,developer.ilike.%${term}%,publisher.ilike.%${term}%`);
      }

      return query
        .not(field, 'is', null)
        .not(field, 'eq', '')
        .order('app_id', { ascending: true })
        .range(from, to);
    });

    // Count occurrences. "Unknown" isn't a useful filter choice (it's the
    // absence of data, ~38% of games for engine), so omit it from the dropdown —
    // consistent with how "Uncategorized" is dropped from the category facet.
    const counts = {};
    data?.forEach(item => {
      const value = item[field];
      if (value && value.trim() && value.trim().toLowerCase() !== 'unknown') {
        counts[value] = (counts[value] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20); // Limit to top 20
  } catch (error) {
    console.error(`Error in getFacetValues for ${field}:`, error);
    throw error;
  }
}

/** The option-count buckets; the open-ended last one takes the catalogue's max. */
const OPTION_COUNT_RANGES = [
  { label: 'No options', min: 0, max: 0 },
  { label: '1-5 options', min: 1, max: 5 },
  { label: '6-10 options', min: 6, max: 10 },
  { label: '11+ options', min: 11, max: null },
];

/**
 * Get launch options count ranges for filtering.
 *
 * Counted by the database, one head count per range, so no rows are moved and
 * the result cannot depend on the row cap however large the catalogue grows.
 * It used to read the column and count in JS from a single unpaged read, which
 * the cap cut at 1,000 games: 396 + 214 + 253 + 137 in a catalogue of 3,064
 * (2026-11-14).
 *
 * @returns {Promise<Array<{label:string, min:number, max:number, count:number}>>}
 * @throws {Error} When any count fails, or comes back without a number. A range
 *   reported as 0 because it could not be counted looks exactly like a real 0.
 */
async function getOptionsCountRanges() {
  try {
    const countRange = ({ min, max }) => {
      let query = supabase
        .from('public_games')
        .select('app_id', { count: 'exact', head: true })
        .gte('total_options_count', min);
      if (max !== null) query = query.lte('total_options_count', max);
      return query;
    };

    const [highest, ...counted] = await Promise.all([
      supabase
        .from('public_games')
        .select('total_options_count')
        .not('total_options_count', 'is', null)
        .order('total_options_count', { ascending: false })
        .limit(1)
        .maybeSingle(),
      ...OPTION_COUNT_RANGES.map(countRange),
    ]);

    for (const result of [highest, ...counted]) {
      if (result.error) throw queryFailed('options count ranges', result.error);
    }
    if (counted.some((result) => typeof result.count !== 'number')) {
      throw new Error('options count ranges failed: a count came back without a number');
    }

    const max = highest.data?.total_options_count ?? 0;
    return OPTION_COUNT_RANGES
      .map((range, i) => ({ ...range, max: range.max ?? max, count: counted[i].count }))
      .filter((range) => range.count > 0);
  } catch (error) {
    console.error('Error in getOptionsCountRanges:', error);
    throw error;
  }
}

/**
 * Get available release years for date filtering
 */
async function getReleaseYears(searchQuery = '') {
  try {
    // Covers every published game, paged past the 1000-row cap
    const data = await fetchAllRows((from, to) => {
      let query = supabase
        .from('public_games')
        .select('release_date');

      for (const term of toOrFilterTerms(searchQuery)) {
        query = query.or(`title.ilike.%${term}%,developer.ilike.%${term}%,publisher.ilike.%${term}%`);
      }

      return query
        .not('release_date', 'is', null)
        .not('release_date', 'eq', '')
        .order('app_id', { ascending: true })
        .range(from, to);
    });

    const years = new Set();
    data?.forEach(item => {
      const dateStr = item.release_date;
      if (dateStr) {
        // Extract year from various date formats
        const yearMatch = dateStr.match(/\b(19|20)\d{2}\b/);
        if (yearMatch) {
          years.add(yearMatch[0]);
        }
      }
    });

    return Array.from(years)
      .sort((a, b) => b.localeCompare(a)); // Newest first, all years included
  } catch (error) {
    console.error('Error in getReleaseYears:', error);
    throw error;
  }
}

/**
 * Get game statistics for progressive disclosure UI
 * Counts games with and without launch options, optionally filtered
 * 
 * @async
 * @function getGameStatistics
 * @param {Object} filters - Filter parameters to scope statistics
 * @param {string} [filters.search] - Search term
 * @param {string} [filters.searchQuery] - Alternative search parameter
 * @param {string} [filters.developer] - Developer filter
 * @param {string} [filters.category] - Category filter
 * @param {string} [filters.year] - Year filter
 * @param {string} [filters.engine] - Engine filter
 * @returns {Promise<Object>} Statistics object with counts and percentages
 * @property {number} withOptions - Count of games with launch options
 * @property {number} withoutOptions - Count of games without launch options
 * @property {number} total - Total games matching filters
 * @property {number} percentageWithOptions - Percentage of games with options
 * @throws {Error} When database queries fail
 */
export async function getGameStatistics(filters = {}) {
  try {
    console.log('📊 Calculating game statistics with filters:', filters);

    const baseFilters = {
      searchTerm: filters.search || filters.searchQuery || '',
      developer: filters.developer || '',
      genre: filters.category || '',
      engine: filters.engine || '',
      yearFilter: filters.year || ''
    };

    // Two count-only queries (head:true transfers no rows). Counting rows in JS
    // instead would silently undercount — Supabase caps returned rows at 1000,
    // so `withOptions` would stop at 1000 while `count` stayed exact.
    let totalQuery = supabase.from('public_games').select('*', { count: 'exact', head: true });
    totalQuery = applySearchFilters(totalQuery, baseFilters);

    let withOptionsQuery = supabase.from('public_games').select('*', { count: 'exact', head: true });
    withOptionsQuery = applySearchFilters(withOptionsQuery, baseFilters).gt('total_options_count', 0);

    const [totalRes, withRes] = await Promise.all([totalQuery, withOptionsQuery]);

    if (totalRes.error || withRes.error) {
      const statsError = totalRes.error || withRes.error;
      console.error('Statistics query error:', statsError);
      throw new Error(`Failed to fetch game statistics from database (${dbErrorDetail(statsError)})`, { cause: statsError });
    }

    const total = totalRes.count || 0;
    const gamesWithOptions = withRes.count || 0;
    const gamesWithoutOptions = total - gamesWithOptions;
    const percentageWithOptions = total > 0 ? (gamesWithOptions / total) * 100 : 0;

    const statistics = {
      withOptions: gamesWithOptions,
      withoutOptions: gamesWithoutOptions,
      total: total,
      percentageWithOptions: Math.round(percentageWithOptions * 10) / 10
    };

    console.log('✅ Statistics calculated:', statistics);
    return statistics;
  } catch (error) {
    console.error('Error in getGameStatistics:', error);
    throw error;
  }
}

/**
 * Fetch every game that has launch options, for sitemap generation.
 * Paginates past Supabase's 1000-row default cap. Only games with an option
 * the page can show are returned — pages for optionless games would be thin
 * content, and the page itself says noindex. `total_options_count > 0` alone
 * is not enough: it counts links, and a game whose every link points at an
 * option the view hides renders no options at all.
 *
 * @async
 * @returns {Promise<Array<{app_id:number, title:string, updated_at:string}>>}
 * @throws {Error} When any page of the read fails, or the hidden options
 *   cannot be counted (the list would then overstate)
 */
export async function getGamesForSitemap() {
  const PAGE = 1000;
  let from = 0;
  const all = [];
  // Never rejects: a failure comes back flagged `degraded`, checked below.
  const phantomsRead = getPhantomOptionCounts();

  while (true) {
    const { data, error } = await supabase
      .from('public_games')
      .select('app_id, title, updated_at, total_options_count')
      .gt('total_options_count', 0)
      .order('app_id', { ascending: true })
      .range(from, from + PAGE - 1);

    // Throw, never return the pages so far: the controller answers a throw
    // with an uncached 500, but would publish a short list as the sitemap and
    // let it be cached for a day.
    if (error) {
      console.error('Error in getGamesForSitemap:', error);
      throw queryFailed(`sitemap games (rows from ${from})`, error);
    }
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < PAGE) break;
    from += PAGE;
  }

  const phantoms = await phantomsRead;
  if (phantoms.degraded) {
    throw new Error('sitemap games: the hidden options could not be counted');
  }
  return withDisplayCounts(all, phantoms)
    .filter((g) => g.display_options_count > 0)
    .map(({ app_id, title, updated_at }) => ({ app_id, title, updated_at }));
}

/**
 * Retrieves complete game information including associated launch options
 * Combines game metadata with launch options in a single response
 * 
 * @async
 * @function fetchGameWithLaunchOptions
 * @param {string|number} gameId - Steam app ID of the game
 * @returns {Promise<Object>} Game object with embedded launch options array
 * @property {number} app_id - Steam app ID
 * @property {string} title - Game title
 * @property {string} developer - Game developer
 * @property {string} publisher - Game publisher
 * @property {string} release_date - Release date string
 * @property {string} engine - Game engine
 * @property {number} total_options_count - Count of launch options
 * @property {Array} launchOptions - Array of launch option objects
 * @throws {Error} When game not found or database query fails
 * 
 * @example
 * const game = await fetchGameWithLaunchOptions(440);
 * // Returns Team Fortress 2 with all launch options
 */
export async function fetchGameWithLaunchOptions(gameId) {
  try {
    const game = await fetchGameRow(gameId);
    const launchOptions = await fetchLaunchOptionsForGame(gameId);
    return { ...game, launchOptions };
  } catch (error) {
    console.error('Error in fetchGameWithLaunchOptions:', error);
    throw error;
  }
}

/**
 * The game's own row, without its options. The game page reads this first so
 * a redirect (wrong slug, hidden duplicate) is decided on one query rather
 * than two: every slug variant was paying for the options it never showed.
 *
 * @param {number} gameId - Steam app ID
 * @returns {Promise<Object>} The `games` row, `duplicate_of` included
 * @throws {HttpError} code GAME_NOT_FOUND when the catalogue has no such row
 * @throws {Error} When the read fails
 */
export async function fetchGameRow(gameId) {
  // Deliberately the table, not public_games: this is the only read that must
  // still see a hidden duplicate row. A link to app 100 (Condition Zero's
  // second App ID) should redirect to the canonical game, and it can't do that
  // if the lookup pretends the row doesn't exist. `duplicate_of` comes back
  // with the row and tells the caller where to send it.
  //
  // maybeSingle, not single: single() reports a missing row as an error
  // (PGRST116), which reached the API as a 500 instead of the 404 below.
  const { data: game, error: gameError } = await supabase
    .from('games')
    .select('*')
    .eq('app_id', gameId)
    .maybeSingle();
  
  if (gameError) {
    console.error('Game fetch error:', gameError);
    throw new Error(`Failed to fetch game with ID ${gameId} (${dbErrorDetail(gameError)})`, { cause: gameError });
  }
  
  // Coded, so callers can tell "not in the catalogue" from "the read
  // failed" without parsing the message. The two need different answers:
  // a 404 tells a search engine the page is gone, and a failed read is not
  // that.
  if (!game) {
    throw new HttpError(404, `Game with ID ${gameId} not found`, 'GAME_NOT_FOUND');
  }

  return game;
}

/**
 * Fetches launch options for a specific game, the game's own first
 * Performs join operations to get complete launch option details
 * 
 * @async
 * @function fetchLaunchOptionsForGame
 * @param {string|number} gameId - Steam app ID of the game
 * @returns {Promise<Array>} Array of launch option objects, in compareGameOptions order
 * @property {string} id - Launch option UUID
 * @property {string} option - Launch command (frontend compatibility)
 * @property {string} command - Launch command
 * @property {string} description - Option description (this game's own when it has one)
 * @property {string} source - Where that description is cited from
 * @property {string|null} source_url - The citation's page
 * @property {string|null} last_verified_at - When that page was last re-read
 * @property {string|null} game_source - This game's own page, when it is extra
 *   evidence rather than the citation (rev 21 §1g); game_source_url and
 *   game_verified_at go with it, and all three are null otherwise
 * @property {number} upvotes - Community upvotes
 * @property {number} downvotes - Community downvotes
 * @property {boolean} verified - Whether option is verified
 * @throws {Error} When database queries fail
 * 
 */
export async function fetchLaunchOptionsForGame(gameId) {
  try {
    // Single query: join game_launch_options → public_launch_options via nested
    // select. The junction can only reach rows that exist, but it can still
    // reach an unsourced one — so the view is what keeps a game page from
    // showing an option the catalogue can't say where it found.
    // risk_level / categories / engine_compatibility come from the slop-scraper
    // metadata migration and drive the badge rendering on the frontend.
    //
    // The four top-level columns are this game's OWN evidence for the flag
    // (slop-scraper rev 21 §1g): what the game's own page says, where, and when
    // it was read. resolveProvenance() decides which text and citation show.
    const { data, error } = await supabase
      .from('game_launch_options')
      .select(`
        description,
        source,
        source_url,
        last_verified_at,
        public_launch_options (
          id,
          command,
          description,
          upvotes,
          downvotes,
          verified,
          source,
          source_url,
          created_at,
          last_verified_at,
          verification_method,
          usage_example,
          effect,
          risk_level,
          categories,
          engine_compatibility
        )
      `)
      .eq('game_app_id', gameId);

    if (error) {
      throw new Error(`Failed to fetch launch options for game ${gameId}: ${error.message}`);
    }

    if (!data || data.length === 0) return [];

    return data
      // A link to an option the view hides arrives with a null embed.
      .filter(row => row.public_launch_options)
      .sort(compareGameOptions)
      .map(row => {
        const option = row.public_launch_options;
        const shown = resolveProvenance(row, option);
        return {
          id: option.id,
          option: option.command,
          command: option.command,
          // null when there is no written text, never an invented stand-in.
          // It said "No description available" and "Community" until 1.7.15;
          // the renderers point to `source_url` instead (shared/descriptionPointer.js).
          description: shown.description || null,
          source: shown.source || null,
          // The citation for the text above: the game's own page when the text
          // is its own, otherwise the shared row's. null means "no link", never
          // "broken"; the view guarantees provenance, not a URL.
          source_url: shown.source_url,
          upvotes: option.upvotes || 0,
          downvotes: option.downvotes || 0,
          verified: option.verified || false,
          risk_level: option.risk_level || null,
          categories: option.categories || [],
          engine_compatibility: option.engine_compatibility || [],
          created_at: option.created_at,
          // When the cited page was last re-read and still listed the flag
          // (rev 20 §7n). null reads as "not yet re-checked", never as stale.
          last_verified_at: shown.last_verified_at,
          verification_method: option.verification_method || null,
          // This game's own page, when it is extra evidence rather than the
          // citation above (rev 21 §1g). All three are null otherwise.
          game_source: shown.game_source,
          game_source_url: shown.game_source_url,
          game_verified_at: shown.game_verified_at,
          // Per-option usage docs from slop-scraper's curated flag dictionary,
          // which documents the flags that reach the most games. Rendered only
          // when set.
          usage_example: option.usage_example || null,
          effect: option.effect || null
        };
      });
  } catch (error) {
    console.error(`Error in fetchLaunchOptionsForGame(${gameId}):`, error.message);
    throw error;
  }
}

/**
 * Finds games worth linking to from a game page.
 *
 * Two signals, in priority order. Engine leads because it is the one that
 * predicts whether a launch option transfers at all — a Source 2 flag means
 * something on another Source 2 game and nothing on a Unity title. Developer is
 * the softer fallback: it groups games a reader plausibly also owns, without
 * implying their options are interchangeable.
 *
 * Only games carrying at least one option are eligible. A link to an empty page
 * wastes a reader's click and hands a crawler a dead end, which is the opposite
 * of why this exists.
 *
 * Reads `public_games`, so a duplicate App ID never surfaces as its own entry.
 *
 * @async
 * @function fetchRelatedGames
 * @param {Object} game - The game being rendered; needs app_id, and engine or developer
 * @param {number} [limit=8] - Maximum number of links to return
 * @returns {Promise<Array<Object>>} Related games, each with app_id, title,
 *   total_options_count, relation ('engine' | 'developer') and label
 */
export async function fetchRelatedGames(game, limit = 8) {
  if (!game?.app_id) return [];

  // "Unknown" is a placeholder the scraper writes, not a value worth grouping on.
  const engine = game.engine && game.engine !== 'Unknown' ? game.engine : null;
  const developer = game.developer && game.developer !== 'Unknown' ? game.developer : null;
  if (!engine && !developer) return [];

  // Over-fetch a little: dropping the current game and de-duplicating across the
  // two signals would otherwise leave a short list.
  const span = limit + 1;

  const matching = (column, value) =>
    supabase
      .from('public_games')
      .select('app_id, title, total_options_count')
      .eq(column, value)
      .neq('app_id', game.app_id)
      .gt('total_options_count', 0)
      // `app_id` breaks ties, the same way the featured tail query does. Without
      // it, games holding equal option counts come back in whatever order the
      // planner chose for that connection, and `.limit(span)` then cuts among
      // them arbitrarily — so two servers reading one database rendered
      // different related lists for the same game, and a cached page could
      // disagree with a fresh one. Which game wins a tie is arbitrary either
      // way; that it is decided the same way every time is the point.
      .order('total_options_count', { ascending: false })
      .order('app_id', { ascending: true })
      .limit(span);

  try {
    const [byEngine, byDeveloper] = await Promise.all([
      engine ? matching('engine', engine) : Promise.resolve({ data: [] }),
      developer ? matching('developer', developer) : Promise.resolve({ data: [] }),
    ]);

    if (byEngine.error) console.error('fetchRelatedGames (engine):', byEngine.error);
    if (byDeveloper.error) console.error('fetchRelatedGames (developer):', byDeveloper.error);

    // Ordering and the `> 0` filter above stay on total_options_count — they
    // are asking "where do we hold the most", which is what that column means.
    // Only the number printed on the card is corrected.
    const merged = mergeRelatedTiers([
      { rows: byEngine.data || [], relation: 'engine', label: engine },
      { rows: byDeveloper.data || [], relation: 'developer', label: developer },
    ], limit);
    return withDisplayCounts(merged, await getPhantomOptionCounts());
  } catch (error) {
    // A game page is worth serving without its related list. It is not worth
    // failing over one.
    console.error('Error in fetchRelatedGames:', error);
    return [];
  }
}
