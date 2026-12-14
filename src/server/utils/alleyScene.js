/**
 * The ramen-alley scene at the top of every dead-end page.
 *
 * Empty layers, stacked in this order, that alley.css paints with the PNGs in
 * /alley/v3/ and animates without script. The static 404 page carries a copy
 * of this exact markup, kept equal by static404.test.js, so this module stays
 * dependency-free.
 */

const OPEN_LAYERS = ['base', 'lantern', 'neon', 'vend', 'cat', 'critter', 'ripples', 'steam', 'rain-far', 'rain-near'];

// The shop is shut on the 503: its neon is dark and no steam rises from a
// door that isn't open.
const CLOSED_LAYERS = OPEN_LAYERS.filter((l) => l !== 'neon' && l !== 'steam');

const LABELS = {
  open: 'A rainy alley at night. In the open door of a warm ramen shop, a tanuki waits with a delivery while a frog cooks behind the counter.',
  closed: 'A rainy alley at night. The ramen shop\'s door is shut, with a sign that reads Closed. Its frog cook sits outside on a crate with a bowl of ramen.',
};

/**
 * @param {{ closed?: boolean }} [options] - `closed` for the 503's shut shop
 * @returns {string} the scene's markup
 */
export function alleySceneHTML({ closed = false } = {}) {
  const layers = (closed ? CLOSED_LAYERS : OPEN_LAYERS)
    .map((l) => `<div class="alley-${l}"></div>`).join('');
  const cls = closed ? 'alley alley--closed' : 'alley';
  return `<div class="${cls}" role="img" aria-label="${closed ? LABELS.closed : LABELS.open}">${layers}</div>`;
}
