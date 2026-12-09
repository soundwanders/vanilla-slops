/**
 * The line above the table that says how many games matched (1.12.0).
 * Pure, so the wording is tested: main.js only writes it into #resultsCount.
 */

const RISK_LABELS = { safe: 'Safe', caution: 'Caution', experimental: 'Experimental' };

/**
 * @param {number} total - Games matching the current filters, all pages
 * @param {{ risk?: string, category?: string, optionSearch?: string }} filters
 * @returns {string} '' for none
 */
export function resultsCountText(total, { risk, category, optionSearch } = {}) {
  if (!total || total <= 0) return '';

  const n = total.toLocaleString('en-US');
  const games = `${n} game${total !== 1 ? 's' : ''}`;

  // When an option-attribute filter is active, say what the games share
  // (e.g. "2,271 games with a Safe option").
  if (optionSearch) return `${games} with the ${optionSearch} launch option`;

  const attrs = [];
  if (risk) attrs.push(RISK_LABELS[risk] || risk);
  if (category) attrs.push(category);
  return attrs.length ? `${games} with a ${attrs.join(' ')} option` : games;
}
