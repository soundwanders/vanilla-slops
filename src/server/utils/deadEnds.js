/**
 * What every dead end says, and the page body that says it.
 *
 * Each one opens onto the ramen alley (alleyScene.js), then its own line and a
 * way back in. The copy was approved word for word. It is constant and holds
 * no `<`, `>`, `&` or `"` (deadEnds.test.js), so it goes into the markup as
 * is, and nothing from the request ever does. The static 404 page carries a
 * copy of deadEndBodyHTML('page'), kept equal by static404.test.js, so this
 * module stays dependency-free apart from the scene.
 */
import { alleySceneHTML } from './alleyScene.js';

/**
 * `title` is the plain tab title. `closed` shuts the shop in the scene.
 * `search` offers the search form; the 503 leaves it out, because search
 * would read the same stalled database.
 */
export const DEAD_ENDS = {
  page: {
    title: 'Page not found',
    label: '404 · PAGE NOT FOUND',
    heading: 'You\'ve wandered a little off the map.',
    message: 'There\'s nothing at this address, but the catalogue\'s right where you left it.',
    closed: false,
    search: true,
  },
  game: {
    title: 'Game not found',
    label: '404 · GAME NOT FOUND',
    heading: 'No game behind this door.',
    message: 'We couldn\'t find a game at this address. Try searching for it.',
    closed: false,
    search: true,
  },
  engine: {
    title: 'Engine not found',
    label: '404 · ENGINE NOT FOUND',
    heading: 'Nothing\'s running on that engine here.',
    message: 'We don\'t have a page for that engine. Try searching for a game that uses it.',
    closed: false,
    search: true,
  },
  unavailable: {
    title: 'Briefly unavailable',
    label: '503',
    heading: 'Sorry, we missed you.',
    message: 'The shop\'s closed for a moment. Give it a few minutes and knock again.',
    closed: true,
    search: false,
  },
};

const SEARCH_FORM = `
    <form class="dead-end-search" role="search" method="get" action="/">
      <label for="dead-end-q" class="sr-only">Search for a game</label>
      <input id="dead-end-q" type="search" name="search" maxlength="200" placeholder="Search for a game…" autocomplete="off" />
      <button type="submit">Search</button>
    </form>
    <nav class="dead-end-links" aria-label="Elsewhere on the site">
      <a href="/">Home</a>
      <a href="/steam-launch-options">Launch options guide</a>
      <a href="/how-it-works">How it works</a>
    </nav>`;

// `href=""` reloads the address the browser shows. The server never builds it:
// Vercel's rewrites add `?path=…` to the URL Express sees, and a link built
// from that once reached production (2026-09-27).
const RETRY_LINKS = `
    <nav class="dead-end-links" aria-label="Elsewhere on the site">
      <a href="">Knock again</a>
      <a href="/">Home</a>
    </nav>`;

/**
 * @param {keyof typeof DEAD_ENDS} kind
 * @returns {string} the page's `<main>`
 */
export function deadEndBodyHTML(kind) {
  const d = DEAD_ENDS[kind];
  return `<main class="dead-end">
    ${alleySceneHTML({ closed: d.closed })}
    <p class="dead-end-label">${d.label}</p>
    <h1 class="dead-end-title">${d.heading}</h1>
    <p class="dead-end-message">${d.message}</p>${d.search ? SEARCH_FORM : RETRY_LINKS}
  </main>`;
}
