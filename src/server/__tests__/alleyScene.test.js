import { describe, it, expect } from 'vitest';
import { alleySceneHTML } from '../utils/alleyScene.js';

// The scene is a stack of empty layers that alley.css paints and animates.
// The order is the stacking order, and the static 404 page carries a copy of
// this exact markup (static404.test.js), so both are pinned here.

const OPEN = ['alley-base', 'alley-lantern', 'alley-neon', 'alley-vend', 'alley-cat',
  'alley-critter', 'alley-ripples', 'alley-steam', 'alley-rain-far', 'alley-rain-near'];
const layers = (html) => [...html.matchAll(/<div class="(alley-[a-z-]+)"><\/div>/g)].map((m) => m[1]);

describe('alleySceneHTML', () => {
  it('stacks the open scene\'s ten layers in order, described for screen readers', () => {
    const html = alleySceneHTML();
    expect(html).toMatch(/^<div class="alley" role="img" aria-label="/);
    expect(html).toContain('aria-label="A rainy alley at night. In the open door of a warm ramen shop, a tanuki waits with a delivery while a frog cooks behind the counter."');
    expect(layers(html)).toEqual(OPEN);
  });

  it('shuts the shop for the closed scene: no neon, no steam', () => {
    const html = alleySceneHTML({ closed: true });
    expect(html).toMatch(/^<div class="alley alley--closed" role="img"/);
    expect(html).toContain('aria-label="A rainy alley at night. The ramen shop\'s door is shut, with a sign that reads Closed. Its frog cook sits outside on a crate with a bowl of ramen."');
    expect(layers(html)).toEqual(OPEN.filter((l) => l !== 'alley-neon' && l !== 'alley-steam'));
  });

  it('carries no inline style and no address: the images come from alley.css', () => {
    for (const html of [alleySceneHTML(), alleySceneHTML({ closed: true })]) {
      expect(html).not.toContain('style=');
      expect(html).not.toContain('http');
    }
  });
});
