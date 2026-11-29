import { describe, it, expect } from 'vitest';
import { noOptionsCellHTML } from '../js/ui/table-shared.js';

// The launch options column of a game with none. The header already says
// "Launch options", so the cell only has to say there are none yet. The old
// "— No known options yet" repeated the header and led with a dash.

describe('a game with no launch options', () => {
  const html = noOptionsCellHTML('Half-Life');

  it('says "None yet"', () => {
    expect(html).toContain('>None yet<');
  });

  it('drops the dash and the old wording', () => {
    expect(html).not.toContain('—');
    expect(html).not.toContain('No known options');
  });

  it('names the game for a screen reader', () => {
    expect(html).toContain('aria-label="No launch options for Half-Life yet"');
  });

  it('escapes the title', () => {
    const hostile = noOptionsCellHTML('"><b>x');
    expect(hostile).not.toContain('<b>');
    expect(hostile).toContain('&quot;&gt;&lt;b&gt;x');
  });
});
