/**
 * The homing bar (1.10.0): while a reader is inside a game's expanded launch
 * options and that game's own row has scrolled out of view, a bar pinned to the
 * top names the game and offers the way back (↑) and the way out (Hide).
 *
 * Only one game is ever open (handleLaunchOptionsClick closes the others), so
 * the bar always points at one place. The open game's row and its expansion
 * glow in the action blue (options.css), so the row is easy to find again.
 *
 * Touches nothing at import: table.js mounts it, and the pure parts are tested
 * in node.
 */

/** Below this many pixels of the expansion left under the bar, it is not worth pinning. */
const MIN_VISIBLE = 48;

/**
 * Whether the bar should show for an open expansion, from viewport geometry.
 * @param {{rowBottom: number, expBottom: number}} rects - The game row's bottom
 *   and the expansion's bottom, from getBoundingClientRect (viewport pixels).
 * @param {number} barHeight
 * @returns {boolean}
 */
export function shouldPin({ rowBottom, expBottom }, barHeight) {
  return rowBottom <= 0 && expBottom > barHeight + MIN_VISIBLE;
}

/**
 * The bar's markup. Built once; update() fills in the game.
 * @returns {string}
 */
export function homingBarHTML() {
  return `<div class="homing-inner">
    <p class="homing-label"><span class="homing-eyebrow">Launch options for</span>
      <strong class="homing-title"></strong><span class="homing-count"></span></p>
    <div class="homing-actions">
      <button type="button" class="homing-btn homing-top"><span aria-hidden="true">↑</span> Back to game</button>
      <button type="button" class="homing-btn homing-hide">Hide</button>
    </div>
  </div>`;
}

/**
 * Mount the bar.
 * @param {{ closeGame: (gameId: string) => void }} deps
 * @returns {{ update: () => void }}
 */
export function mountHomingBar({ closeGame }) {
  const bar = document.createElement('div');
  bar.className = 'homing-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Open launch options');
  bar.hidden = true;
  bar.innerHTML = homingBarHTML();
  document.body.appendChild(bar);

  const title = bar.querySelector('.homing-title');
  const count = bar.querySelector('.homing-count');
  const top = bar.querySelector('.homing-top');
  let gameId = null;

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gameRow = (id) => document.querySelector(`tr.game-row[data-game-id="${CSS.escape(id)}"]`);
  const button = (id) => document.querySelector(`.launch-options-btn[data-game-id="${CSS.escape(id)}"]`);

  // Back to the game's own row, a little below the top edge so none of it is
  // cut off (flush to the edge clipped a phone's card), or centred after Hide.
  // Then focus its Options/Hide button there.
  const GAP = 12;
  const goTo = (id, block) => {
    const row = gameRow(id);
    if (!row) return;
    const r = row.getBoundingClientRect();
    const top = block === 'center'
      ? window.scrollY + r.top - Math.max(GAP, (window.innerHeight - r.height) / 2)
      : window.scrollY + r.top - GAP;
    window.scrollTo({ top: Math.max(0, top), behavior: reduced() ? 'auto' : 'smooth' });
    button(id)?.focus({ preventScroll: true });
  };

  top.addEventListener('click', () => { if (gameId) goTo(gameId, 'start'); });
  bar.querySelector('.homing-hide').addEventListener('click', () => {
    if (!gameId) return;
    const id = gameId;
    closeGame(id);
    // The options collapse under the reader; land them on the game instead
    // of wherever the page ends up.
    goTo(id, 'center');
    update();
  });

  function update() {
    const open = document.querySelector('.launch-options-row.is-open');
    const id = open?.dataset.gameId;
    const row = id ? gameRow(id) : null;
    if (!open || !row) { bar.hidden = true; gameId = null; return; }

    const pin = shouldPin({
      rowBottom: row.getBoundingClientRect().bottom,
      expBottom: open.getBoundingClientRect().bottom,
    }, bar.offsetHeight || 56);

    if (pin && id !== gameId) {
      gameId = id;
      const name = row.querySelector('.game-page-link')?.textContent?.trim() || 'this game';
      const n = open.querySelectorAll('.launch-option').length;
      title.textContent = name;
      count.textContent = n ? ` · ${n} option${n === 1 ? '' : 's'}` : '';
      top.setAttribute('aria-label', `Back to ${name}`);
    }
    if (!pin) gameId = null;

    // Sit over the table, not the whole window, so it reads as the table's.
    const table = document.querySelector('.table-container');
    if (pin && table) {
      const r = table.getBoundingClientRect();
      bar.style.left = `${Math.max(0, r.left)}px`;
      bar.style.width = `${Math.min(window.innerWidth, r.width)}px`;
    }
    bar.hidden = !pin;
  }

  let raf = 0;
  const schedule = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; update(); });
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  return { update };
}
