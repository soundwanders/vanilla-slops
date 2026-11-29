import { describe, it, expect } from 'vitest';
import { isLinuxOnly, tintCommandHTML } from '../commandTokens.js';

const escapeHtml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const unescape = (s) => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (html) => unescape(html.replace(/<\/?span[^>]*>/g, ''));
const tint = (s) => tintCommandHTML(s, escapeHtml);

// Steam runs a launch option through a shell only on Linux, so an environment
// variable or a wrapper around %command% does nothing on Windows. Decided from
// the command's shape: on 2026-11-28, 32 of the 109 options tagged Proton-Deck
// were plain game flags (-nomoviestartup, -vrmode) that work everywhere.
describe('isLinuxOnly', () => {
  it.each([
    'PROTON_NO_ESYNC=1',
    'WINEDLLOVERRIDES=dxgi=n,b',
    'DXVK_HUD=fps %command%',
    'gamemoderun %command%',
    'mangohud %command%',
  ])('is true for %s', (cmd) => expect(isLinuxOnly(cmd)).toBe(true));

  it.each([
    '-nomoviestartup',
    '-ResX=1920',
    '+fps_max 144',
    '-Dorg.lwjgl.opengl.Window.undecorated=true',
    '--fps=#',
    '',
  ])('is false for %s', (cmd) => expect(isLinuxOnly(cmd)).toBe(false));

  it('survives a missing command', () => {
    expect(isLinuxOnly(undefined)).toBe(false);
    expect(isLinuxOnly(null)).toBe(false);
  });
});

describe('tintCommandHTML', () => {
  it('tints a flag and its value', () => {
    expect(tint('+fps_max 144')).toBe('<span class="tk-key">+fps_max</span> <span class="tk-val">144</span>');
  });

  it('splits a flag at its equals sign', () => {
    expect(tint('-ResX=1920')).toBe('<span class="tk-key">-ResX</span>=<span class="tk-val">1920</span>');
  });

  it('tints an environment variable and dims %command%', () => {
    expect(tint('PROTON_NO_ESYNC=1 %command%')).toBe(
      '<span class="tk-key">PROTON_NO_ESYNC</span>=<span class="tk-val">1</span> <span class="tk-wrap">%command%</span>',
    );
  });

  it('splits at the first equals sign only', () => {
    expect(tint('WINEDLLOVERRIDES=d3d12=b,n;dxgi=b,n')).toBe(
      '<span class="tk-key">WINEDLLOVERRIDES</span>=<span class="tk-val">d3d12=b,n;dxgi=b,n</span>',
    );
  });

  it('leaves a wrapper tool name as a key', () => {
    expect(tint('gamemoderun %command%')).toBe('<span class="tk-key">gamemoderun</span> <span class="tk-wrap">%command%</span>');
  });

  it.each([
    '+fps_max 144', '-ResX=1920', 'PROTON_NO_ESYNC=1 %command%',
    'WINEDLLOVERRIDES=d3d12=b,n;dxgi=b,n', '-a  -b', ' -lead', '+set r_fullscreen "1"', '',
  ])('never changes the text of %j', (cmd) => {
    expect(plain(tint(cmd))).toBe(cmd);
  });

  it('escapes every piece', () => {
    const html = tint('-x=<img src=x onerror=alert(1)> "q" &');
    expect(html).not.toContain('<img');
    expect(html).not.toMatch(/"q"/);
    expect(plain(html)).toBe('-x=<img src=x onerror=alert(1)> "q" &');
  });
});
