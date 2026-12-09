import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TABLE_COLUMNS, studioNames, studioCellHTML } from '../js/ui/table-shared.js';
import { resultsCountText } from '../js/resultsCount.js';

// 1.12.0: Developer and Publisher became one Studio column. They held the same
// name on most rows (Valve, Valve), and the space they took made titles wrap.

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const tableJs = read('../js/ui/table.js');

describe('the table has five columns', () => {
  it('in this order, with these labels', () => {
    expect(TABLE_COLUMNS.map((c) => c.label)).toEqual(['Game Title', 'Studio', 'Release Date', 'Engine', 'Launch Options']);
  });

  it('sorts Studio by developer, as Developer sorted before', () => {
    expect(TABLE_COLUMNS.find((c) => c.label === 'Studio').field).toBe('developer');
    expect(TABLE_COLUMNS.map((c) => c.field)).toEqual(['title', 'developer', 'release_date', null, 'options']);
  });

  // The open options row spans gameRow.children.length, so a header, a
  // skeleton or a row with a different count left an empty column beside them.
  it('builds the header, the skeleton and each row from the same list', () => {
    expect(tableJs).toMatch(/TABLE_COLUMNS\.map\(buildSortHeader\)/);
    expect(tableJs).toMatch(/TABLE_COLUMNS\.map\(\(\{ label \}\)/);
    const row = tableJs.slice(tableJs.indexOf('function createGameRowHTML'), tableJs.indexOf('function generateLaunchOptionsButton'));
    expect(row.match(/<td /g)).toHaveLength(5);
    expect(tableJs).not.toMatch(/game-publisher-cell|DATA_LABELS\.publisher/);
  });
});

describe('the Studio cell', () => {
  it('shows a name once when developer and publisher agree', () => {
    expect(studioNames('Valve', 'Valve')).toEqual(['Valve']);
    expect(studioNames('CD PROJEKT RED', ' cd projekt red ')).toEqual(['CD PROJEKT RED']);
  });

  it('shows both, developer first, when they differ', () => {
    expect(studioNames('Rockstar North', 'Rockstar Games')).toEqual(['Rockstar North', 'Rockstar Games']);
  });

  it('shows whichever is known when one is missing', () => {
    expect(studioNames('Valve', null)).toEqual(['Valve']);
    expect(studioNames('Valve', 'Unknown')).toEqual(['Valve']);
    expect(studioNames('', 'Rockstar Games')).toEqual(['Rockstar Games']);
    expect(studioNames(null, undefined)).toEqual([]);
  });

  it('renders one name plainly and a publisher in a quieter span', () => {
    expect(studioCellHTML('Valve', 'Valve')).toBe('<span title="Valve">Valve</span>');
    expect(studioCellHTML('Rockstar North', 'Rockstar Games')).toBe(
      '<span title="Rockstar North · Rockstar Games">Rockstar North<span class="studio-pub"> · Rockstar Games</span></span>',
    );
    expect(studioCellHTML(null, null)).toBe('<span title="Unknown">Unknown</span>');
  });

  it('escapes both names', () => {
    const html = studioCellHTML('<b>x</b>', '"><i>y');
    expect(html).not.toMatch(/<b>|<i>/);
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).toContain('&quot;&gt;&lt;i&gt;y');
  });
});

describe('the results count', () => {
  it('says how many games, with a thousands separator', () => {
    expect(resultsCountText(3468, {})).toBe('3,468 games');
    expect(resultsCountText(1, {})).toBe('1 game');
  });

  it('says nothing for none', () => {
    expect(resultsCountText(0, {})).toBe('');
  });

  it('keeps the option-filter wording', () => {
    expect(resultsCountText(2271, { risk: 'safe' })).toBe('2,271 games with a Safe option');
    expect(resultsCountText(14, { risk: 'safe', category: 'Display' })).toBe('14 games with a Safe Display option');
    expect(resultsCountText(1, { optionSearch: '-novid' })).toBe('1 game with the -novid launch option');
  });

  // A two-second success-green flash after every load read as an alert.
  it('does not flash green after a load', () => {
    const main = read('../js/main.js');
    expect(main).not.toMatch(/showSuccessFeedback/);
    expect(main).not.toMatch(/resultsCount\.style\.color/);
  });
});
