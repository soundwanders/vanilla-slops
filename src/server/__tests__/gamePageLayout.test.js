import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// The game page's order, read off the HTML. The banner and the details share
// the header row (the banner alone left ~40% of the width empty), and Related
// games sits where a reader finds it: straight after the notice on a game with
// no options, above "How to apply" on a game with them.

const service = vi.hoisted(() => ({
  fetchGameRow: vi.fn(),
  fetchRelatedGames: vi.fn(async () => []),
  fetchLaunchOptionsForGame: vi.fn(),
}));
vi.mock('../services/gamesService.js', () => service);

const { gamePageController } = await import('../controllers/seoController.js');

const CS2 = {
  app_id: 730, title: 'Counter-Strike 2', duplicate_of: null, developer: 'Valve',
  publisher: 'Valve', release_date: '2012-08-21', engine: 'Source 2', engine_detail: 'Source 2',
};
const OPTION = {
  id: 'o1', command: '-novid', description: 'Skip the intro video', source: 'Valve Developer Community',
  source_url: 'https://developer.valvesoftware.com/wiki/Command_Line_Options', risk_level: 'safe',
  categories: ['Skip-Intro'], engine_compatibility: ['Source 2'], created_at: '2026-06-27T00:00:00Z',
};
const RELATED = [{ app_id: 570, title: 'Dota 2', display_options_count: 21, label: 'Source 2' }];

async function html(game, options, related = RELATED) {
  service.fetchGameRow.mockResolvedValue(game);
  service.fetchLaunchOptionsForGame.mockResolvedValue(options);
  service.fetchRelatedGames.mockResolvedValue(related);
  const res = { set: vi.fn(() => res), redirect: vi.fn(), send: vi.fn(), status: vi.fn(() => res), type: vi.fn(() => res) };
  await gamePageController({ params: { appid: String(game.app_id), slug: 'counter-strike-2' }, originalUrl: '/game/730/counter-strike-2' }, res);
  return res.send.mock.calls[0][0];
}
const before = (page, a, b) => {
  const [i, j] = [page.indexOf(a), page.indexOf(b)];
  expect(i, `${a} is missing`).toBeGreaterThan(-1);
  expect(j, `${b} is missing`).toBeGreaterThan(-1);
  expect(i, `${a} should come before ${b}`).toBeLessThan(j);
};

beforeEach(() => {
  for (const fn of Object.values(service)) fn.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('the game page header', () => {
  it('puts the banner and the details in one header, above the title', async () => {
    const page = await html(CS2, [OPTION]);
    before(page, '<div class="game-hero', 'class="seo-art"');
    before(page, 'class="seo-art"', '<dl class="game-meta">');
    before(page, '<dl class="game-meta">', '<h1');
  });

  it('lists the details as label and value', async () => {
    const page = await html(CS2, [OPTION]);
    expect(page).toContain('<dt>Developer</dt><dd>Valve</dd>');
    expect(page).toContain('<dt>Released</dt><dd>2012-08-21</dd>');
    expect(page).toMatch(/<dt>Engine<\/dt><dd><a href="\/engine\/[^"]+">Source 2<\/a><\/dd>/);
  });

  it('sets the details beside the banner when they fit', async () => {
    const page = await html(CS2, [OPTION]);
    expect(page).toContain('<div class="game-hero game-hero--side">');
  });

  // Assassin's Creed Syndicate's developer is 150 characters, which stood a
  // 538px column of one-word lines beside a 204px banner.
  it('stacks the details under the banner when a value is too long for the side', async () => {
    const credit = 'Ubisoft Quebec, in collaboration with Ubisoft Annecy, Bucharest, Kiev, Montreal, Montpellier, Shanghai, Singapore, Sofia, Toronto studios';
    const page = await html({ ...CS2, developer: credit }, [OPTION]);
    expect(page).toContain('<div class="game-hero">');
    expect(page).toContain('<dl class="game-meta">');
  });

  it('shows the banner alone when there are no details', async () => {
    const bare = { app_id: 730, title: 'Counter-Strike 2', duplicate_of: null };
    const page = await html(bare, [OPTION]);
    expect(page).not.toContain('class="game-meta"');
    before(page, '<div class="game-hero">', 'class="seo-art"');
  });
});

describe('where Related games sits', () => {
  it('comes straight after the notice on a game with no options', async () => {
    const page = await html(CS2, []);
    before(page, 'class="seo-empty"', 'class="related-games"');
    before(page, 'class="related-games"', 'class="seo-footer-cta"');
  });

  it('comes after the options and above How to apply on a game with them', async () => {
    const page = await html(CS2, [OPTION]);
    before(page, 'class="launch-options-list', 'class="related-games"');
    before(page, 'class="related-games"', 'class="how-to-apply"');
  });
});

describe('the option list on a game page', () => {
  const many = (n) => Array.from({ length: n }, (_, i) => ({ ...OPTION, id: `o${i}`, command: `-flag${i}` }));

  it('heads the list with its count', async () => {
    const page = await html(CS2, many(3));
    expect(page).toContain('<h2 class="options-title">Launch options <span class="options-head-count">3</span></h2>');
    before(page, 'class="options-head"', 'class="launch-options-list');
  });

  it('renders the filter hidden from 8 options, for game-copy.js to reveal', async () => {
    expect(await html(CS2, many(8))).toMatch(/<div class="option-filter" hidden>/);
    expect(await html(CS2, many(7))).not.toContain('class="option-filter"');
  });

  it('draws rows through the shared builder', async () => {
    expect(await html(CS2, [OPTION])).toContain('<div class="option-lead">');
  });

  it('sets Linux-only options under their own heading, after the rest', async () => {
    const esync = { ...OPTION, id: 'e', command: 'PROTON_NO_ESYNC=1', categories: ['Proton-Deck'] };
    const page = await html(CS2, [OPTION, esync]);
    before(page, '-novid', 'On Linux / Steam Deck');
    before(page, 'On Linux / Steam Deck', 'PROTON_NO_ESYNC');
  });

  it('shows no list header on a game with no options', async () => {
    expect(await html(CS2, [])).not.toContain('options-head');
  });
});

// 1.10.0: the options section may run wider than the 900px prose column, so a
// desktop gets two columns of side-by-side rows.
describe('the options section', () => {
  it('is its own section, which the stylesheet lets run wider', async () => {
    const page = await html(CS2, [OPTION]);
    expect(page).toContain('<section class="game-options" aria-label="Launch options">');
  });
});
