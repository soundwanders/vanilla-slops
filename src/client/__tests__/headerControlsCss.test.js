import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { strip, mediaBlocks, without, rules } from './cssRules.js';

// The two header controls, the theme toggle and the Guides button (1.11.1).
// Neither paints anything around itself: no ring, no tinted patch, no lift.
// A pointer is answered by the control's own ink: the toggle's icon fills in
// the warm accent ("Slops" in the wordmark), the Guides text darkens and its
// chevron nudges down. These pin that, the touch size, and the phone layout
// that used to push the toggle onto a row of its own.

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const STYLES = '../styles/';
const files = readdirSync(fileURLToPath(new URL(STYLES, import.meta.url))).filter((f) => f.endsWith('.css'));
const css = (f) => strip(read(STYLES + f));

const HOVERISH = /(#theme-toggle|\.nav-menu-button)[^,{]*:(hover|focus-visible|active)|\.nav-menu\[open\]\s*>\s*\.nav-menu-button/;

describe('the header controls paint nothing around themselves', () => {
  it('the toggle rests with no ring, no fill and no shadow', () => {
    const [, body] = rules(css('components.css')).find(([sel]) => sel === '#theme-toggle');
    expect(body).toMatch(/background:\s*none/);
    expect(body).toMatch(/border:\s*0/);
    expect(body).not.toMatch(/box-shadow/);
  });

  it.each(files)('%s gives neither control a background, border, shadow or lift when pointed at, focused or open', (file) => {
    for (const [sel, body] of rules(css(file))) {
      if (!HOVERISH.test(sel)) continue;
      // The icon and chevron inside may move; the control itself may not.
      if (/\.(theme-icon|icon-sun|icon-moon|nav-menu-chevron)\b|\b(path|circle)\b/.test(sel)) continue;
      expect(body, `${file}: ${sel}`).not.toMatch(/background|border-color|box-shadow|transform/);
    }
  });
});

describe('a pointer is answered by the control itself', () => {
  const comp = css('components.css');

  it('fills the toggle icon in the warm accent', () => {
    const hover = mediaBlocks(comp, /\(hover:\s*hover\)/).map(([, b]) => b).join('\n');
    expect(hover).toMatch(/#theme-toggle:hover\s*\{[^}]*color:\s*var\(--color-accent-warm\)/);
    expect(hover).toMatch(/#theme-toggle:hover \.theme-icon :is\(path, circle\)\s*\{[^}]*fill-opacity:\s*1/);
  });

  it('gives keyboard focus the same fill', () => {
    expect(comp).toMatch(/#theme-toggle:focus-visible\s*\{[^}]*color:\s*var\(--color-accent-warm\)/);
    expect(comp).toMatch(/#theme-toggle:focus-visible \.theme-icon :is\(path, circle\)\s*\{[^}]*fill-opacity:\s*1/);
  });

  it('darkens the Guides text and nudges its chevron, not the button', () => {
    const nav = css('nav-menu.css');
    expect(nav).toMatch(/\.nav-menu-button:hover\s*\{[^}]*color:\s*var\(--color-text-primary\)/);
    const motion = mediaBlocks(nav, /prefers-reduced-motion:\s*no-preference/).map(([, b]) => b).join('\n');
    expect(motion).toMatch(/\.nav-menu-button:hover \.nav-menu-chevron\s*\{[^}]*transform:\s*translateY\(2px\)/);
  });

  // A phone has no hover: a tap would leave a bare :hover rule applied, and
  // the control would stay lit after the theme had changed.
  it.each(files)('%s keeps every hover of the two controls behind (hover: hover)', (file) => {
    const outside = without(css(file), /\(hover:\s*hover\)/);
    expect(outside).not.toMatch(/(#theme-toggle|\.nav-menu-button)[^,{]*:hover/);
  });

  it.each(['components.css', 'nav-menu.css'])('%s moves the icon or chevron only for visitors who allow motion', (file) => {
    const still = without(css(file), /prefers-reduced-motion:\s*no-preference/);
    for (const [sel, body] of rules(still)) {
      if (!/#theme-toggle|\.nav-menu/.test(sel) || !/:(hover|focus-visible|active)/.test(sel)) continue;
      expect(body, `${file}: ${sel}`).not.toMatch(/transform/);
    }
  });
});

describe('touch size and the phone header', () => {
  it('keeps the toggle a 44px-wide, 48px-tall touch target on phones', () => {
    const phone = mediaBlocks(css('responsive.css'), /max-width:\s*768px/).map(([, b]) => b).join('\n');
    const [, body] = rules(phone).find(([sel]) => sel === '#theme-toggle');
    expect(body).toMatch(/width:\s*44px/);
    expect(body).toMatch(/min-width:\s*44px/);
    expect(body).toMatch(/height:\s*var\(--space-12\)/);
  });

  it('hides the wordmark on the narrowest phones, in em so it follows the text size', () => {
    const narrow = mediaBlocks(css('seo.css'), /max-width:\s*23\.4em/).map(([, b]) => b).join('\n');
    expect(narrow).toMatch(/\.seo-home span\s*\{[^}]*display:\s*none/);
  });

  it('leaves the home link its name once the wordmark is hidden', () => {
    expect(read('../../server/controllers/seoController.js')).toContain(
      '<a href="/" class="seo-home" aria-label="Vanilla Slops home">',
    );
  });
});
