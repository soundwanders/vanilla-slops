import { describe, it, expect } from 'vitest';
import {
  renderOptionRow, renderOptionList, renderOptionsHead, OPTION_FILTER_THRESHOLD, optionMatches,
  humanizeSource, formatAddedDate, pasteableCommand,
} from '../optionRow.js';

// One option row for every surface: game pages, engine hubs, the guide and the
// homepage's expanded rows. They were hand-kept copies of each other.

const escapeHtml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const ctx = { escapeHtml, idPrefix: 'opt' };

const NOVID = {
  id: 'a', command: '-novid', description: 'Skip the intro video (Source engine games)',
  source: 'Valve Developer Community', source_url: 'https://developer.valvesoftware.com/wiki/Command_Line_Options',
  risk_level: 'safe', categories: ['Skip-Intro'], created_at: '2026-06-27T17:08:57Z',
  last_verified_at: '2026-09-24T12:00:00Z', effect: 'The startup video does not play.', usage_example: '-novid',
  game_source: 'PCGamingWiki', game_source_url: 'https://www.pcgamingwiki.com/w/index.php?curid=144',
  game_verified_at: '2026-09-27T14:00:00Z', upvotes: 0,
};
const ESYNC = {
  id: 'b', command: 'PROTON_NO_ESYNC=1', description: 'Disable eventfd-based synchronisation (Linux, Proton)',
  source: 'Valve Proton', source_url: 'https://github.com/ValveSoftware/Proton', risk_level: 'safe',
  categories: ['Proton-Deck'], usage_example: 'PROTON_NO_ESYNC=1 %command%', created_at: '2026-07-08T03:01:30Z',
};
const BARE = {
  id: 'c', command: '-noipx', description: null, source: 'Steam Community',
  source_url: 'https://www.protondb.com/app/550', risk_level: 'experimental', categories: ['Uncategorized'],
};
const HIGH = { id: 'd', command: '-high', description: 'High priority', source: 'Universal', risk_level: 'caution', categories: [] };

describe('renderOptionRow', () => {
  const row = (o, i = 0) => renderOptionRow(o, ctx, i);

  it('copies the pasteable form, and shows it tinted', () => {
    const html = row(ESYNC);
    expect(html).toContain('data-command="PROTON_NO_ESYNC=1 %command%"');
    expect(html).toContain('<span class="tk-key">PROTON_NO_ESYNC</span>=<span class="tk-val">1</span> <span class="tk-wrap">%command%</span>');
  });

  it('puts the category tags under the command, without Uncategorized', () => {
    const html = row(NOVID);
    expect(html).toMatch(/<div class="option-lead">[\s\S]*class="option-command"[\s\S]*<div class="option-tags"><span class="cat-chip">Skip-Intro<\/span><\/div>[\s\S]*<\/div>\s*<div class="option-body">/);
    expect(row(BARE)).not.toContain('option-tags');
    expect(row(HIGH)).not.toContain('option-tags');
  });

  it('points to the source when there is no description, and never prints null', () => {
    const html = row(BARE);
    expect(html).toContain('What Steam Community says');
    expect(html).not.toMatch(/>\s*null\s*</);
  });

  it('marks the risk on the row and on the line', () => {
    expect(row(NOVID)).toMatch(/<li class="launch-option risk-rail-safe"/);
    expect(row(HIGH)).toContain('<span class="option-risk option-risk-caution">Caution</span>');
    expect(row(BARE)).toContain('risk-rail-experimental');
    expect(row({ ...HIGH, risk_level: 'bogus' })).not.toMatch(/risk-rail|option-risk/);
  });

  it('ties Details to its block, with ids unique per index', () => {
    const html = row(NOVID, 3);
    expect(html).toContain('aria-controls="opt-3"');
    expect(html).toContain('id="opt-3"');
    expect(html).toContain('aria-expanded="false"');
    expect(row(NOVID, 4)).toContain('id="opt-4"');
  });

  it('keeps the effect, dates and the game\'s own citation inside Details', () => {
    const detail = row(NOVID).split('class="option-detail"')[1];
    expect(detail).toContain('The startup video does not play.');
    expect(detail).toContain('Added Jun 27, 2026');
    expect(detail).toContain('Last checked Sep 24, 2026');
    expect(detail).toContain('Also documented for this game on');
  });

  it('shows the game\'s citation only with a safe URL', () => {
    expect(row({ ...NOVID, game_source_url: 'javascript:alert(1)' })).not.toContain('Also documented');
  });

  it('links the source on the line', () => {
    expect(row(NOVID)).toMatch(/<div class="option-line">[\s\S]*<a class="option-source" href="https:\/\/developer\.valvesoftware\.com\/wiki\/Command_Line_Options"/);
  });

  it('escapes category, description and source', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const html = row({ ...NOVID, categories: [evil], description: evil, source: evil, effect: evil });
    expect(html).not.toContain('<img');
  });

  it('flags a match when the caller says so', () => {
    const html = renderOptionRow(NOVID, { ...ctx, isMatch: () => true }, 0);
    expect(html).toContain('launch-option risk-rail-safe option-match');
    expect(html).toContain('Matches filter');
  });

  it('renders Details closed unless the caller asks for it open', () => {
    expect(row(NOVID)).toContain('aria-expanded="false"');
    expect(row(NOVID)).not.toContain('detail-open');
    const open = renderOptionRow(NOVID, { ...ctx, detailOpen: true }, 0);
    expect(open).toMatch(/<li class="launch-option[^"]* detail-open"/);
    expect(open).toContain('aria-expanded="true"');
  });

  it('carries a lowercased search haystack of command and description', () => {
    expect(row(NOVID)).toContain('data-search="-novid skip the intro video (source engine games)"');
  });
});

describe('renderOptionList', () => {
  const lists = (html) => html.match(/<ul class="launch-options-list[^"]*"/g) || [];

  it('sets the Linux options apart after the rest', () => {
    const html = renderOptionList([NOVID, ESYNC, HIGH], ctx);
    expect(lists(html)).toEqual(['<ul class="launch-options-list"', '<ul class="launch-options-list options-linux"']);
    expect(html.match(/On Linux \/ Steam Deck/g)).toHaveLength(1);
    const [main, linux] = html.split('options-tier');
    expect(main).toContain('-novid');
    expect(main).toContain('-high');
    expect(linux).toContain('PROTON_NO_ESYNC');
  });

  it('draws no heading when every option is Linux, or none is', () => {
    expect(renderOptionList([ESYNC], ctx)).not.toContain('options-tier');
    expect(renderOptionList([NOVID, HIGH], ctx)).not.toContain('options-tier');
  });

  it('matched options lead with no divider among them', () => {
    const isMatch = (o) => o.id === 'b' || o.id === 'd';
    const html = renderOptionList([NOVID, ESYNC, HIGH], { ...ctx, isMatch });
    const first = html.split('</ul>')[0];
    expect(first.indexOf('PROTON_NO_ESYNC')).toBeLessThan(first.indexOf('-high'));
    expect(first.indexOf('-high')).toBeLessThan(first.indexOf('-novid'));
    expect(html).not.toContain('options-tier');
    expect(html.match(/data-command="PROTON_NO_ESYNC=1 %command%"/g)).toHaveLength(1);
  });

  it('gives every row in the list its own id', () => {
    const ids = renderOptionList([NOVID, ESYNC, HIGH, BARE], ctx).match(/ id="opt-\d+"/g);
    expect(new Set(ids).size).toBe(4);
  });

  it('renders nothing for no options', () => {
    expect(renderOptionList([], ctx)).toBe('');
  });
});

describe('the helpers both renderers used to copy', () => {
  it('humanizeSource reads slugs and names an unnamed source "Source"', () => {
    expect(humanizeSource('manual_curation')).toBe('Manual curation');
    expect(humanizeSource('ProtonDB')).toBe('ProtonDB');
    expect(humanizeSource(null)).toBe('Source');
  });

  it('formatAddedDate reads ISO dates and drops junk', () => {
    expect(formatAddedDate('2026-06-27T17:08:57Z')).toBe('Jun 27, 2026');
    expect(formatAddedDate('nope')).toBe('');
    expect(formatAddedDate(null)).toBe('');
  });

  it('pasteableCommand uses the example only when it is this command, spelled runnably', () => {
    expect(pasteableCommand(ESYNC, ESYNC.command)).toBe('PROTON_NO_ESYNC=1 %command%');
    expect(pasteableCommand({ usage_example: 'PROTON_NO_ESYNC=1 %command%' }, 'PROTON_NO_ESYNC=0')).toBe('PROTON_NO_ESYNC=0');
    expect(pasteableCommand({ usage_example: '-w 1920 -h 1080' }, '-w')).toBe('-w');
  });
});

describe('renderOptionsHead', () => {
  const eight = Array.from({ length: 8 }, (_, i) => ({ ...NOVID, id: `n${i}`, risk_level: i === 0 ? 'caution' : 'safe' }));

  it('titles the list with its count', () => {
    expect(renderOptionsHead(eight, { escapeHtml })).toContain('<h2 class="options-title">Launch options <span class="options-head-count">8</span></h2>');
  });

  it('lists only the risk levels the page shows', () => {
    const html = renderOptionsHead(eight, { escapeHtml });
    expect(html).toContain('<li class="risk-key risk-key-safe">Safe</li>');
    expect(html).toContain('<li class="risk-key risk-key-caution">Caution</li>');
    expect(html).not.toContain('risk-key-experimental');
  });

  it(`offers a filter from ${OPTION_FILTER_THRESHOLD} options, and not below`, () => {
    expect(OPTION_FILTER_THRESHOLD).toBe(8);
    expect(renderOptionsHead(eight, { escapeHtml })).toContain('placeholder="Filter these 8 options…"');
    expect(renderOptionsHead(eight.slice(0, 7), { escapeHtml })).not.toContain('option-filter');
  });

  it('can render the filter hidden, for a page that reveals it with script', () => {
    expect(renderOptionsHead(eight, { escapeHtml, filterHidden: true })).toMatch(/<div class="option-filter" hidden>/);
  });

  it('can take a heading level, for a page that already has its own h2', () => {
    expect(renderOptionsHead(eight, { escapeHtml, level: 3 })).toContain('<h3 class="options-title">');
  });
});

describe('review fixes (1.9.0)', () => {
  const ENV2 = { ...ESYNC, id: 'e2', command: 'DXVK_HUD=fps', usage_example: null, risk_level: 'caution' };

  // A game whose options are all environment variables, filtered by risk: the
  // matched one floats up, and a heading under it would say it works on Windows.
  it('draws no Linux heading when only Linux options lead', () => {
    const html = renderOptionList([ESYNC, ENV2], { ...ctx, isMatch: (o) => o.id === 'e2' });
    expect(html).not.toContain('options-tier');
  });

  it('heads the Linux section one level below the list title', () => {
    expect(renderOptionList([NOVID, ESYNC], ctx)).toContain('<h3 class="options-tier">');
    expect(renderOptionList([NOVID, ESYNC], { ...ctx, tierLevel: 4 })).toContain('<h4 class="options-tier">On Linux / Steam Deck</h4>');
  });

  it('names each Details button after its command', () => {
    expect(renderOptionRow(NOVID, ctx, 0)).toMatch(/<span class="odt-label">Details<\/span><span class="sr-only"> for -novid<\/span>/);
  });
});

// 1.10.0: category chips narrow a long list in place, and the lists sit in one
// block whose own width lays them out (one column or two).
describe('category chips', () => {
  const PERF = { ...HIGH, id: 'p', command: '-threads', categories: ['Performance'] };
  const DUAL = { ...NOVID, id: 'x', command: '-dual', categories: ['Display', 'Performance'] };
  const NONE = { ...HIGH, id: 'n', command: '-none', categories: ['Uncategorized'] };
  const many = [NOVID, PERF, DUAL, NONE, HIGH, { ...PERF, id: 'p2', command: '-p2' }, { ...DUAL, id: 'x2', command: '-x2' }, { ...NONE, id: 'n2', command: '-n2' }];

  it('tags each row with its groups, "Other" when it has none', () => {
    expect(renderOptionRow(DUAL, ctx, 0)).toContain('data-groups="Display|Performance"');
    expect(renderOptionRow(NONE, ctx, 0)).toContain('data-groups="Other"');
    expect(renderOptionRow(HIGH, ctx, 0)).toContain('data-groups="Other"');
  });

  it('offers All plus one chip per group, most options first and Other last', () => {
    const html = renderOptionsHead(many, { escapeHtml });
    const chips = [...html.matchAll(/<button type="button" class="option-chip" data-group="([^"]*)" aria-pressed="(true|false)">([^<]+)<span class="option-chip-count">(\d+)<\/span>/g)]
      .map((m) => [m[1], m[2], m[3].trim(), Number(m[4])]);
    expect(chips).toEqual([
      ['', 'true', 'All', 8],
      ['Performance', 'false', 'Performance', 4],
      ['Display', 'false', 'Display', 2],
      ['Skip-Intro', 'false', 'Skip-Intro', 1],
      ['Other', 'false', 'Other', 3],
    ]);
    expect(html).toContain('<div class="option-chips" role="group" aria-label="Show by category">');
  });

  it('offers no chips below the filter threshold, or with only one group', () => {
    expect(renderOptionsHead(many.slice(0, 7), { escapeHtml })).not.toContain('option-chips');
    const oneGroup = many.map((o, i) => ({ ...o, id: `g${i}`, categories: ['Display'] }));
    expect(renderOptionsHead(oneGroup, { escapeHtml })).not.toContain('option-chips');
  });

  it('renders the chips hidden alongside the filter, for script to reveal', () => {
    expect(renderOptionsHead(many, { escapeHtml, filterHidden: true })).toContain('<div class="option-chips" role="group" aria-label="Show by category" hidden>');
  });

  it('escapes a group name', () => {
    const evil = { ...NOVID, id: 'e', categories: ['"><img src=x>'] };
    const html = renderOptionsHead([...many, evil], { escapeHtml }) + renderOptionRow(evil, ctx, 0);
    expect(html).not.toContain('<img');
  });

  it('wraps the lists in one block, the width the layout reads', () => {
    const html = renderOptionList([NOVID, ESYNC], ctx);
    expect(html.startsWith('<div class="options-block">')).toBe(true);
    expect(html.trim().endsWith('</div>')).toBe(true);
  });
});

describe('optionMatches', () => {
  it('matches the query against command and description, and the chip against the groups', () => {
    expect(optionMatches({ search: '-novid skip intro', groups: 'Skip-Intro' }, '', '')).toBe(true);
    expect(optionMatches({ search: '-novid skip intro', groups: 'Skip-Intro' }, 'skip', '')).toBe(true);
    expect(optionMatches({ search: '-novid skip intro', groups: 'Skip-Intro' }, 'vulkan', '')).toBe(false);
    expect(optionMatches({ search: '-dual', groups: 'Display|Performance' }, '', 'Performance')).toBe(true);
    expect(optionMatches({ search: '-dual', groups: 'Display|Performance' }, '', 'Audio')).toBe(false);
    expect(optionMatches({ search: '-dual', groups: 'Display|Performance' }, 'dual', 'Display')).toBe(true);
    expect(optionMatches({ search: '-dual', groups: 'Display|Performance' }, 'nope', 'Display')).toBe(false);
  });
});
