import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// The guide's two reference tables. Every flag they print stands on a published
// catalogue row, so a withdrawn or relabelled option takes its cell with it
// instead of leaving a claim the catalogue no longer makes.

const service = vi.hoisted(() => ({
  getGuideData: vi.fn(),
  getEngineHubIndex: vi.fn(),
}));
vi.mock('../services/gamesService.js', () => service);

const { renderEngineTable, renderLinuxTable, guideController } = await import('../controllers/seoController.js');

const UNITY = 'Unity Engine';
const UNREAL = 'Unreal Engine';
const SOURCE = 'Source Engine';
const opt = (command, engines = [], extra = {}) => [command, {
  command, engine_compatibility: engines, risk_level: 'safe', description: `${command} does a thing`,
  source: 'Valve Proton', source_url: 'https://github.com/ValveSoftware/Proton', ...extra,
}];
const HUBS = [
  { engine: UNITY, slug: 'unity-engine' },
  { engine: UNREAL, slug: 'unreal-engine' },
  { engine: SOURCE, slug: 'source-engine' },
];
const rowOf = (html, job) => html.split('<tr>').find((r) => r.includes(`>${job}</th>`)) || '';

describe('the engine table', () => {
  it('prints a cell only when its command is published and labelled for that engine', () => {
    const html = renderEngineTable(new Map([opt('-force-d3d11', [UNITY]), opt('-dx11', [UNITY])]), HUBS);
    const row = rowOf(html, 'DirectX 11');
    expect(row).toContain('data-command="-force-d3d11"');
    // -dx11 is published, but labelled for Unity, not Unreal: no claim for Unreal.
    expect(row).not.toContain('-dx11');
    expect(row.match(/class="flag-none"/g)).toHaveLength(2);
  });

  it('needs every command a cell stands on', () => {
    const half = renderEngineTable(new Map([opt('-windowed', [SOURCE]), opt('-novid', [SOURCE])]), HUBS);
    expect(rowOf(half, 'Borderless')).toBe('');
    const both = renderEngineTable(new Map([opt('-windowed', [SOURCE]), opt('-noborder', [SOURCE])]), HUBS);
    expect(rowOf(both, 'Borderless')).toContain('data-command="-windowed -noborder"');
  });

  it('drops a row with nothing left, and the whole table when nothing backs it', () => {
    const html = renderEngineTable(new Map([opt('-novid', [SOURCE])]), HUBS);
    expect(html).toContain('>Skip intros</th>');
    expect(html).not.toContain('>Vulkan</th>');
    expect(renderEngineTable(new Map(), HUBS)).toBe('');
  });

  it('prints the value a cell adds, and keeps each flag with its value', () => {
    const html = renderEngineTable(new Map([opt('-w', [SOURCE]), opt('-h', [SOURCE])]), HUBS);
    expect(html).toContain('data-command="-w 1920 -h 1080"');
    expect(html).toContain('<span class="flag-word">-w 1920</span> <span class="flag-word">-h 1080</span>');
  });

  it('links an engine to its hub only when the hub is indexable', () => {
    const html = renderEngineTable(new Map([opt('-novid', [SOURCE])]), [HUBS[0]]);
    expect(html).toContain('<a href="/engine/unity-engine">Unity</a>');
    expect(html).toContain('<th scope="col">Source</th>');
  });
});

describe('the Linux list', () => {
  it('lists the catalogue\'s own text, without a "(Linux)" the section already says', () => {
    const html = renderLinuxTable(new Map([
      opt('gamemoderun %command%', [], { description: 'Run the game under Feral GameMode (Linux)' }),
      opt('PROTON_LOG=1', [], { description: 'Write a Proton debug log (Linux, Proton)', usage_example: 'PROTON_LOG=1 %command%' }),
    ]));
    expect(html).toContain('>Run the game under Feral GameMode</td>');
    expect(html).toContain('>Write a Proton debug log</td>');
    expect(html).not.toContain('(Linux');
  });

  it('copies the pasteable form', () => {
    const html = renderLinuxTable(new Map([opt('PROTON_LOG=1', [], { usage_example: 'PROTON_LOG=1 %command%' })]));
    expect(html).toContain('data-command="PROTON_LOG=1 %command%"');
  });

  it('leaves out an option that is not Safe or has no description', () => {
    const html = renderLinuxTable(new Map([
      opt('PROTON_LOG=1', [], { risk_level: 'caution' }),
      opt('PROTON_NO_ESYNC=1', [], { description: null }),
      opt('PROTON_ENABLE_NVAPI=1'),
    ]));
    expect(html).not.toContain('PROTON_LOG=1');
    expect(html).not.toContain('PROTON_NO_ESYNC=1');
    expect(html).toContain('PROTON_ENABLE_NVAPI=1');
    expect(renderLinuxTable(new Map())).toBe('');
  });

  it('never links a source URL that is not http(s)', () => {
    const html = renderLinuxTable(new Map([opt('PROTON_LOG=1', [], { source_url: 'javascript:alert(1)' })]));
    expect(html).not.toContain('javascript:');
    expect(html).toContain('<td class="flag-src">Valve Proton</td>');
  });
});

describe('the guide page', () => {
  beforeEach(() => {
    service.getGuideData.mockResolvedValue({
      options: new Map([opt('-novid', [SOURCE]), opt('PROTON_LOG=1')]),
      featured: [],
    });
    service.getEngineHubIndex.mockResolvedValue({ hubs: HUBS.map((h) => ({ ...h, indexable: true, flags: 3, games: 5 })) });
  });

  async function page() {
    const res = { set: vi.fn(() => res), type: vi.fn(() => res), send: vi.fn() };
    await guideController({}, res);
    return res.send.mock.calls[0][0];
  }

  it('names the page for what it holds', async () => {
    expect(await page()).toContain('<title>Steam Launch Options &amp; Commands</title>');
  });

  it('asks for every command the tables stand on', async () => {
    await page();
    const asked = service.getGuideData.mock.calls[0][0];
    for (const command of ['-force-d3d11', '-dx11', '-novid', '-screen-width', 'PROTON_LOG=1']) {
      expect(asked).toContain(command);
    }
  });

  it('carries both tables and the stacking order', async () => {
    const html = await page();
    expect(html).toContain('class="flag-table flag-table--engines"');
    expect(html).toContain('class="flag-table flag-table--list"');
    expect(html).toContain('<pre class="guide-stack">');
  });

  it('says "set", the word people search with', async () => {
    expect(await page()).toContain('How to set a launch option on Steam');
  });
});

describe('copying a flag', () => {
  it('is wired in the server pages\' copy script', () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const script = fs.readFileSync(path.join(dir, '../../client/public/game-copy.js'), 'utf8');
    expect(script).toContain(".flag-copy[data-command]");
  });
});
