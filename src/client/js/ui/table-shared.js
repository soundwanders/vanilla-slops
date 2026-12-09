import { MOBILE_BREAKPOINT, TOUCH_TARGET_MIN_PX } from '../constants.js';

export const CONFIG = {
  ANIMATION_DELAY: 300,
  FEEDBACK_DURATION: 2000,
  MOBILE_BREAKPOINT,
  TOUCH_TARGET_MIN: TOUCH_TARGET_MIN_PX,
  SELECTORS: {
    tableContainer: '#table-container',
    launchOptionsRow: '.launch-options-row.is-open',
    launchOptionsBtn: '.launch-options-btn'
  },
  CLASSES: {
    gamesTable: 'games-table',
    launchOptionsRow: 'launch-options-row',
    launchOptionsCell: 'launch-options-cell',
    launchOption: 'launch-option',
    optionCommand: 'option-command',
    emptyTableState: 'empty-table-state',
    mobileResponsive: 'mobile-responsive-table'
  },
  DATA_LABELS: {
    title: 'Game Title',
    studio: 'Studio',
    releaseDate: 'Release Date',
    engine: 'Engine',
    launchOptions: 'Launch Options'
  }
};

/**
 * The table's columns, in order: the header, the loading skeleton and every
 * row are built from this one list, so they cannot disagree on the count (the
 * open options row spans as many columns as its game row has cells).
 * `field` is the API sort key, or null for a column that does not sort.
 * Studio sorts by developer, the name it shows first. Developer and Publisher
 * were two columns until 1.12.0; they held the same name on most rows.
 */
export const TABLE_COLUMNS = [
  { label: CONFIG.DATA_LABELS.title, field: 'title' },
  { label: CONFIG.DATA_LABELS.studio, field: 'developer' },
  { label: CONFIG.DATA_LABELS.releaseDate, field: 'release_date' }, // ISO YYYY-MM-DD sorts chronologically
  { label: CONFIG.DATA_LABELS.engine, field: null },
  { label: CONFIG.DATA_LABELS.launchOptions, field: 'options' },
];

const studioName = (name) => {
  const s = typeof name === 'string' ? name.trim() : '';
  return s && s.toLowerCase() !== 'unknown' ? s : '';
};

/**
 * The names a game's Studio cell shows: the developer, then the publisher
 * only when it is a different name (case and outer spaces ignored). Either
 * alone when the other is missing; none when both are.
 * @param {string|null|undefined} developer
 * @param {string|null|undefined} publisher
 * @returns {string[]}
 */
export function studioNames(developer, publisher) {
  const dev = studioName(developer);
  const pub = studioName(publisher);
  if (!dev) return pub ? [pub] : [];
  if (!pub || pub.toLowerCase() === dev.toLowerCase()) return [dev];
  return [dev, pub];
}

/**
 * The Studio cell's content. A differing publisher follows the developer in a
 * quieter span; the title attribute carries both, in full.
 * @param {string|null|undefined} developer
 * @param {string|null|undefined} publisher
 * @returns {string} HTML
 */
export function studioCellHTML(developer, publisher) {
  const names = studioNames(developer, publisher).map(escapeHtml);
  if (names.length === 0) return '<span title="Unknown">Unknown</span>';
  const [dev, pub] = names;
  return pub
    ? `<span title="${dev} · ${pub}">${dev}<span class="studio-pub"> · ${pub}</span></span>`
    : `<span title="${dev}">${dev}</span>`;
}

export const TableState = {
  openLaunchOptionsRows: new Set(),
  currentStats: { withOptions: 0, withoutOptions: 0, total: 0 },
  currentFilters: {},
  activeOptionFilter: { category: '', risk: '', command: '' },
  sortConfig: {},
  isInitialized: false,
  isMobile: false,
  touchDevice: false
};

export function getTableContainer() {
  const container = document.querySelector(CONFIG.SELECTORS.tableContainer);
  if (!container) console.error('Table container not found');
  return container;
}

export function getOpenLaunchOptionsCount() {
  return document.querySelectorAll(CONFIG.SELECTORS.launchOptionsRow).length;
}

/**
 * Whether a keypress should fire the copy control on an option command.
 *
 * Exported, and a named function rather than an inline condition, so the rule
 * can be pinned by a test. It used to carry `&& !TableState.touchDevice`, and
 * `'ontouchstart' in window` is true of every touchscreen laptop, Surface and
 * keyboard-attached tablet — so on those machines the copy control took focus
 * and announced itself as a button while doing nothing at all when pressed.
 * A keydown is a keyboard event whether or not the screen also accepts touch.
 *
 * @param {string} key - KeyboardEvent.key
 * @returns {boolean}
 */
export function isCopyActivationKey(key) {
  return key === 'Enter' || key === ' ';
}

// Safe in text and in a quoted attribute alike, so callers need not know which
// they are writing. The old textContent/innerHTML round trip left `"` alone,
// and eight published descriptions contain one: each broke out of the
// `data-search="…"` attribute on its option card. Matches seoController's.
export function escapeHtml(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * The string a user should actually paste into Steam.
 *
 * Usually that is the stored command. The exception is a wrapper tool: Steam
 * substitutes `%command%` with the game's executable, so the tool has to be
 * written in front of it — `gamemoderun %command%`, `mangohud %command%`.
 *
 * Those two used to be stored as the bare tool names `gamemode` and `mangohud`,
 * which do nothing at all when pasted, and this function existed to serve the
 * working form from usage_example instead. **They now store the working form
 * directly** (slop-scraper rev 15), so for those two rows the substitution is a
 * no-op — the example and the command are the same string. The rule below is
 * unchanged and still earns its place: it keys on the shape of the example, not
 * on those two names, so it goes on covering the Proton variables and any
 * wrapper documented later. It also still handles the old bare spellings, which
 * costs nothing and means a stale cached payload degrades quietly.
 *
 * Keyed on the example wrapping `%command%` rather than on a hardcoded list of
 * tool names, so a wrapper documented later needs no code change.
 *
 * Two conditions, and the second one is not optional. Most usage examples are
 * illustrative rather than literal — `-w 640` is documented as
 * `-w 1920 -h 1080` — so an example may describe a *different setting* than the
 * option it hangs off. The dictionary also attaches one example per Proton
 * variable name to rows carrying different values, which is the case that bit:
 * `PROTON_NO_ESYNC=0` is documented as `PROTON_NO_ESYNC=1 %command%`, and
 * substituting on the wrap alone offered someone the flag that *enables* esync
 * from the row for disabling it. Requiring the example to start with the stored
 * command keeps the substitution to examples that are the same option, spelled
 * runnably.
 *
 * @param {Object} option - Launch option record
 * @param {string} command - The stored command, already resolved
 * @returns {string} The command as it should be pasted
 */
// Lives in src/shared/optionRow.js since 1.9.0, where the server-rendered
// pages use the same rule; re-exported so its importers here need not move.
export { pasteableCommand } from '../../../shared/optionRow.js';

/**
 * The launch options cell of a game with none. The column header already
 * says "Launch options", so the cell only says there are none yet.
 *
 * @param {string} gameTitle
 * @returns {string}
 */
export function noOptionsCellHTML(gameTitle) {
  return `
    <span class="no-options-text" aria-label="No launch options for ${escapeHtml(gameTitle)} yet">
      <span class="no-options-label">None yet</span>
    </span>
  `;
}
