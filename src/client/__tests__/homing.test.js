import { describe, it, expect } from 'vitest';
import { shouldPin, homingBarHTML } from '../js/ui/homing.js';

// The homing bar pins the open game's name and the ways back and out while the
// reader is inside its options and the game's own row has scrolled away.

describe('shouldPin', () => {
  const bar = 56;

  it('pins once the game row is above the window and options remain below the bar', () => {
    expect(shouldPin({ rowBottom: -10, expBottom: 900 }, bar)).toBe(true);
    expect(shouldPin({ rowBottom: 0, expBottom: 900 }, bar)).toBe(true);
  });

  it('stays away while the game row is still on screen', () => {
    expect(shouldPin({ rowBottom: 30, expBottom: 900 }, bar)).toBe(false);
  });

  it('lets go as the last options leave the window, so it never covers the next game', () => {
    expect(shouldPin({ rowBottom: -2000, expBottom: bar + 48 }, bar)).toBe(false);
    expect(shouldPin({ rowBottom: -2000, expBottom: bar + 49 }, bar)).toBe(true);
    expect(shouldPin({ rowBottom: -2000, expBottom: -5 }, bar)).toBe(false);
  });
});

describe('homingBarHTML', () => {
  const html = homingBarHTML();

  it('offers the way back and the way out as real buttons', () => {
    expect(html).toMatch(/<button type="button" class="homing-btn homing-top">/);
    expect(html).toMatch(/<button type="button" class="homing-btn homing-hide">Hide<\/button>/);
  });

  it('leaves the game name to be filled as text, never as markup', () => {
    expect(html).toContain('<strong class="homing-title"></strong>');
  });
});
