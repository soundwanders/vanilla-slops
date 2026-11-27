import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Every dead end opens onto the ramen alley: its own line, and a way back in.
// The copy was approved word for word, and the 503 is the one page where the
// shop is shut and search (which would read the same stalled database) is
// left out. Status codes and caching are pinned by cacheHeaders.test.js.

const service = vi.hoisted(() => ({
  fetchGameRow: vi.fn(),
  fetchRelatedGames: vi.fn(async () => []),
  fetchLaunchOptionsForGame: vi.fn(),
  getEngineHubIndex: vi.fn(),
}));
vi.mock('../services/gamesService.js', () => service);

const { gamePageController, pageNotFoundController, engineHubController } = await import('../controllers/seoController.js');
const { DEAD_ENDS } = await import('../utils/deadEnds.js');

function mockRes() {
  const res = {
    set: vi.fn(() => res), redirect: vi.fn(), send: vi.fn(), json: vi.fn(),
    status: vi.fn(() => res), type: vi.fn(() => res),
  };
  return res;
}
const html = (res) => res.send.mock.calls[0][0];
const status = (res) => res.status.mock.calls[0][0];

async function surfaces() {
  const page = mockRes();
  pageNotFoundController({}, page);

  const game = mockRes();
  service.fetchGameRow.mockRejectedValueOnce(Object.assign(new Error('Game with ID 1 not found'), { code: 'GAME_NOT_FOUND' }));
  await gamePageController({ params: { appid: '1' }, originalUrl: '/game/1' }, game);

  const engine = mockRes();
  service.getEngineHubIndex.mockResolvedValueOnce({ hubs: [] });
  await engineHubController({ params: { slug: 'nope' }, originalUrl: '/engine/nope' }, engine);

  const unavailable = mockRes();
  service.fetchGameRow.mockRejectedValueOnce(new Error('Failed to fetch game with ID 440 (PGRST003)'));
  await gamePageController({ params: { appid: '440' }, originalUrl: '/game/440' }, unavailable);

  return { page, game, engine, unavailable };
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('the dead ends', () => {
  it.each([
    ['page', 404, '404 · PAGE NOT FOUND', 'You\'ve wandered a little off the map.', 'There\'s nothing at this address, but the catalogue\'s right where you left it.'],
    ['game', 404, '404 · GAME NOT FOUND', 'No game behind this door.', 'We couldn\'t find a game at this address. Try searching for it.'],
    ['engine', 404, '404 · ENGINE NOT FOUND', 'Nothing\'s running on that engine here.', 'We don\'t have a page for that engine. Try searching for a game that uses it.'],
    ['unavailable', 503, '503', 'Sorry, we missed you.', 'The shop\'s closed for a moment. Give it a few minutes and knock again.'],
  ])('%s answers %i with its own words', async (kind, code, label, heading, message) => {
    const res = (await surfaces())[kind];
    expect(status(res)).toBe(code);
    const body = html(res);
    expect(body).toContain(`<p class="dead-end-label">${label}</p>`);
    expect(body).toContain(`<h1 class="dead-end-title">${heading}</h1>`);
    expect(body).toContain(`<p class="dead-end-message">${message}</p>`);
  });

  it.each([['page', 'Page not found'], ['game', 'Game not found'], ['engine', 'Engine not found'], ['unavailable', 'Briefly unavailable']])(
    '%s keeps a plain tab title', async (kind, title) => {
      expect(html((await surfaces())[kind])).toContain(`<title>${title} — Vanilla Slops</title>`);
    },
  );

  it.each(['page', 'game', 'engine'])('%s opens onto the alley, with search and three ways back', async (kind) => {
    const body = html((await surfaces())[kind]);
    expect(body).toContain('<div class="alley" role="img"');
    expect(body).toMatch(/<form class="dead-end-search" role="search" method="get" action="\/">/);
    expect(body).toContain('name="search"');
    expect(body).toContain('maxlength="200"');
    expect(body).toMatch(/<label for="dead-end-q" class="sr-only">Search for a game<\/label>/);
    for (const href of ['href="/"', 'href="/steam-launch-options"', 'href="/how-it-works"']) expect(body).toContain(href);
  });

  it('shuts the shop on the 503: closed scene, knock again, no search', async () => {
    const body = html((await surfaces()).unavailable);
    expect(body).toContain('<div class="alley alley--closed" role="img"');
    expect(body).toContain('<a href="">Knock again</a>');
    expect(body).toContain('href="/"');
    expect(body).not.toContain('<form');
  });

  it('loads the theme, and nothing from another origin', async () => {
    for (const res of Object.values(await surfaces())) {
      const body = html(res);
      expect(body).toContain('<script src="/game-theme.js"></script>');
      expect(body).not.toMatch(/(src|href)="https?:/);
    }
  });

  it('holds copy that never needs escaping', () => {
    for (const entry of Object.values(DEAD_ENDS)) {
      for (const text of [entry.title, entry.label, entry.heading, entry.message]) expect(text).not.toMatch(/[<>&"]/);
    }
  });
});
