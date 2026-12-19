/**
 * @fileoverview One launch option, as a row, for every surface that lists
 * them: game pages, engine hubs and the guide (seoController) and the
 * homepage's expanded rows (table.js). Until 1.9.0 each kept its own copy of
 * this markup and of the helpers below, kept in step by hand.
 *
 * The row reads left to right: the command and its category tags; then what
 * it does, and one quiet line of risk, source and Details. Everything else
 * (Effect, Example, dates, the game's own citation) waits behind Details.
 *
 * Isomorphic and dependency-free, like everything in src/shared/. The caller
 * passes its own escaper.
 */

import { safeHttpUrl } from './safeUrl.js';
import { descriptionPointerHTML } from './descriptionPointer.js';
import { isLinuxOnly, tintCommandHTML } from './commandTokens.js';

const RISK_LABELS = { safe: 'Safe', caution: 'Caution', experimental: 'Experimental' };

// A non-answer the scraper once left behind (no rows on 2026-11-22, kept as a
// guard). Shown as the pointer to the source instead, like a missing one.
const PLACEHOLDER_DESCRIPTIONS = new Set(['launch option from pcgamingwiki']);

const COPY_ICONS =
  '<svg class="ci-icon ci-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
  '<svg class="ci-icon ci-done" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
const CHEVRON =
  '<svg class="odt-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

/**
 * Raw source values are sometimes slugs ("manual_curation"); present them
 * readably and leave clean names alone. An unnamed source is "Source", never
 * "Community".
 * @param {string|null|undefined} src
 * @returns {string}
 */
export function humanizeSource(src) {
  const s = (src || 'Source').trim();
  if (s.includes('_')) {
    const spaced = s.replace(/_/g, ' ');
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
  }
  return s;
}

/**
 * @param {string|null|undefined} iso
 * @returns {string} e.g. "Jun 27, 2026", or '' for a missing or junk date
 */
export function formatAddedDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * The command as it should be pasted. Wrappers and Proton variables store a
 * form that does nothing on its own; their usage example wraps `%command%`.
 * The example is used only when it starts with the stored command, because an
 * example may document a different setting than its row (`PROTON_NO_ESYNC=0`
 * is documented as `PROTON_NO_ESYNC=1 %command%`, the flag that does the
 * opposite).
 * @param {{usage_example?: string|null}} option
 * @param {string} command - The stored command
 * @returns {string}
 */
export function pasteableCommand(option, command) {
  const example = option.usage_example || '';
  return example.includes('%command%') && example.startsWith(command) ? example : command;
}

function cleanDescription(desc) {
  const d = (desc || '').trim();
  return PLACEHOLDER_DESCRIPTIONS.has(d.toLowerCase()) ? '' : d;
}

function sourceHTML(option, esc) {
  const label = esc(humanizeSource(option.source));
  // safeHttpUrl rejects any scheme but http(s): escaping keeps a URL inside its
  // attribute but cannot stop `javascript:`.
  const href = safeHttpUrl(option.source_url);
  return href
    ? `<a class="option-source" href="${esc(href)}" target="_blank" rel="noopener noreferrer" title="Source: ${label} (opens in a new tab)">${label}</a>`
    : `<span class="option-source">${label}</span>`;
}

// This game's own page for the flag, when it is extra evidence rather than the
// citation (slop-scraper rev 21 §1g). Nothing renders without a safe URL.
function gameEvidenceHTML(option, esc) {
  const href = safeHttpUrl(option.game_source_url);
  if (!href) return '';
  const checked = formatAddedDate(option.game_verified_at);
  return 'Also documented for this game on ' +
    `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(humanizeSource(option.game_source))}</a>` +
    (checked ? ` · checked ${checked}` : '');
}

/**
 * @typedef {Object} RowContext
 * @property {(s: string) => string} escapeHtml
 * @property {string} idPrefix - Unique per list in the document
 * @property {(option: Object) => boolean} [isMatch] - Homepage filter match
 * @property {3|4} [tierLevel] - The Linux heading's level: one below the list
 *   title (h3 under a page's h2, h4 under the homepage's h3)
 * @property {boolean} [detailOpen] - Render Details open (How It Works'
 *   annotated example, whose markers point into it)
 */

/**
 * @param {Object} option - A launch option as the API sends it
 * @param {RowContext} ctx
 * @param {number} index - Position in its list; makes the Details id unique
 * @returns {string}
 */
export function renderOptionRow(option, ctx, index) {
  const esc = ctx.escapeHtml;
  const command = option.command || option.option || '';
  const pasteable = pasteableCommand(option, command);
  const description = cleanDescription(option.description);
  const risk = RISK_LABELS[option.risk_level] ? option.risk_level : '';
  const isMatch = Boolean(ctx.isMatch && ctx.isMatch(option));
  const detailId = `${ctx.idPrefix}-${index}`;

  const tags = Array.isArray(option.categories)
    ? option.categories.filter((c) => c && c !== 'Uncategorized').map((c) => `<span class="cat-chip">${esc(c)}</span>`).join('')
    : '';
  // A wrapper's example is its command now, so an Example row would repeat it.
  const showExample = option.usage_example && option.usage_example !== pasteable;
  const usage = (option.effect || showExample)
    ? '<dl class="option-usage">' +
      (option.effect ? `<div class="option-usage-row"><dt>Effect</dt><dd>${esc(option.effect)}</dd></div>` : '') +
      (showExample ? `<div class="option-usage-row"><dt>Example</dt><dd><code>${esc(option.usage_example)}</code></dd></div>` : '') +
      '</dl>'
    : '';
  const added = formatAddedDate(option.created_at);
  const checked = formatAddedDate(option.last_verified_at);
  const provenance = [
    added && `Added ${added}`,
    checked && `<span title="Last re-checked against its source">Last checked ${checked}</span>`,
    gameEvidenceHTML(option, esc),
  ].filter(Boolean).join(' · ');

  const groups = esc(optionGroups(option).join('|'));
  const open = Boolean(ctx.detailOpen);
  const itemClass = ['launch-option', risk && `risk-rail-${risk}`, isMatch && 'option-match', open && 'detail-open'].filter(Boolean).join(' ');
  const searchText = esc(`${command} ${description}`.toLowerCase().trim());

  return `<li class="${itemClass}" data-search="${searchText}" data-groups="${groups}">
  <div class="option-lead">
    <div class="option-command" data-command="${esc(pasteable)}" role="button" tabindex="0" aria-label="Copy launch option: ${esc(pasteable)}">
      <code>${tintCommandHTML(pasteable, esc)}</code>
      <span class="copy-indicator" aria-hidden="true">${COPY_ICONS}<span class="copy-word">Copy</span></span>
    </div>
    ${tags ? `<div class="option-tags">${tags}</div>` : ''}
  </div>
  <div class="option-body">
    ${description
    ? `<p class="option-description">${esc(description)}</p>`
    : descriptionPointerHTML({ label: option.source ? humanizeSource(option.source) : '', href: safeHttpUrl(option.source_url) }, esc)}
    <div class="option-line">
      ${risk ? `<span class="option-risk option-risk-${risk}">${RISK_LABELS[risk]}</span>` : ''}
      ${sourceHTML(option, esc)}
      ${isMatch ? '<span class="option-match-flag" title="Matches your active filter">Matches filter</span>' : ''}
      ${option.upvotes > 0 ? `<span class="option-votes">👍 ${Number(option.upvotes)}</span>` : ''}
      <button class="option-detail-toggle" type="button" aria-expanded="${open}" aria-controls="${detailId}"><span class="odt-label">Details</span><span class="sr-only"> for ${esc(pasteable)}</span>${CHEVRON}</button>
    </div>
    <div class="option-detail" id="${detailId}"><div class="option-detail-inner">
      ${usage}
      ${provenance ? `<p class="option-provenance">${provenance}</p>` : ''}
    </div></div>
  </div>
</li>`;
}

/**
 * The rows as lists: every option that works on any platform first, then the
 * Linux-only ones under their own heading. The server already ranks Linux
 * options last (compareGameOptions); this draws the break.
 *
 * With ctx.isMatch (the homepage's category/risk filter), matched options lead
 * the first list so the reader sees why the game matched, and no heading
 * separates them.
 *
 * @param {Object[]} options
 * @param {RowContext} ctx
 * @returns {string}
 */
export function renderOptionList(options, ctx) {
  if (!Array.isArray(options) || options.length === 0) return '';
  const cmd = (o) => o.command || o.option || '';
  const matched = ctx.isMatch ? options.filter((o) => ctx.isMatch(o)) : [];
  const rest = ctx.isMatch ? options.filter((o) => !ctx.isMatch(o)) : options;
  const main = [...matched, ...rest.filter((o) => !isLinuxOnly(cmd(o)))];
  const linux = rest.filter((o) => isLinuxOnly(cmd(o)));

  // The heading says "everything above works anywhere", so it needs a
  // non-Linux option above it. A matched Linux option floated to the top of
  // an all-Linux game is not one.
  const split = linux.length > 0 && main.some((o) => !isLinuxOnly(cmd(o)));
  const first = split ? main : [...main, ...linux];

  let i = 0;
  const rows = (list) => list.map((o) => renderOptionRow(o, ctx, i++)).join('\n');
  let html = `<div class="options-block">\n<ul class="launch-options-list">\n${rows(first)}\n</ul>`;
  if (split) {
    const h = `h${ctx.tierLevel === 4 ? 4 : 3}`;
    html += `\n<${h} class="options-tier">On Linux / Steam Deck</${h}>\n<ul class="launch-options-list options-linux">\n${rows(linux)}\n</ul>`;
  }
  // One block around the lists: its width, not the viewport's, decides one
  // column or two (options.css), because the homepage's expansion is narrower
  // than a game page at the same window width.
  return `${html}\n</div>`;
}

/** A list this long or longer gets an in-place filter and category chips. */
export const OPTION_FILTER_THRESHOLD = 8;

/** The chip for options with no category. */
export const OTHER_GROUP = 'Other';

/**
 * The groups an option belongs to, for the category chips: its categories
 * except "Uncategorized", or "Other" when that leaves none.
 * @param {{categories?: string[]}} option
 * @returns {string[]}
 */
export function optionGroups(option) {
  const cats = Array.isArray(option.categories)
    ? option.categories.filter((c) => c && c !== 'Uncategorized')
    : [];
  return cats.length ? cats : [OTHER_GROUP];
}

/**
 * Whether a row shows under the filter text and the chosen chip. Both pages'
 * scripts use the same rule (game-copy.js keeps a copy; keep them in step).
 * @param {{search: string, groups: string}} row - data-search and data-groups
 * @param {string} query - Lowercased, trimmed filter text ('' for none)
 * @param {string} group - The chosen chip's group ('' for All)
 * @returns {boolean}
 */
export function optionMatches(row, query, group) {
  if (query && !(row.search || '').includes(query)) return false;
  if (group && !(row.groups || '').split('|').includes(group)) return false;
  return true;
}

// "All N", then one chip per group (most options first, "Other" last). Only
// worth offering when there are two groups to choose between.
function chipsMarkup(options, ctx) {
  const esc = ctx.escapeHtml;
  const counts = new Map();
  for (const o of options) for (const g of optionGroups(o)) counts.set(g, (counts.get(g) || 0) + 1);
  if (counts.size < 2) return '';
  const order = [...counts.entries()]
    .filter(([g]) => g !== OTHER_GROUP)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (counts.has(OTHER_GROUP)) order.push([OTHER_GROUP, counts.get(OTHER_GROUP)]);
  const chip = (group, label, n, on) =>
    `<button type="button" class="option-chip" data-group="${esc(group)}" aria-pressed="${on}">${esc(label)} <span class="option-chip-count">${n}</span></button>`;
  return `<div class="option-chips" role="group" aria-label="Show by category"${ctx.filterHidden ? ' hidden' : ''}>` +
    chip('', 'All', options.length, true) +
    order.map(([g, n]) => chip(g, g, n, false)).join('') +
    '</div>';
}

/**
 * The list's header: its title and count, a key to the risk colours the rows
 * actually use, and (from OPTION_FILTER_THRESHOLD options) a filter box.
 *
 * @param {Object[]} options
 * @param {{escapeHtml: (s: string) => string, filterHidden?: boolean, level?: 2|3}} ctx
 *   filterHidden renders the filter with `hidden`, for a page whose script
 *   reveals it, so a page without script never shows a box that does nothing.
 * @returns {string}
 */
export function renderOptionsHead(options, ctx) {
  const count = Array.isArray(options) ? options.length : 0;
  const h = ctx.level === 3 ? 'h3' : 'h2';
  const present = new Set((options || []).map((o) => o.risk_level));
  const legend = Object.entries(RISK_LABELS)
    .filter(([level]) => present.has(level))
    .map(([level, label]) => `<li class="risk-key risk-key-${level}">${label}</li>`)
    .join('');
  const chips = count >= OPTION_FILTER_THRESHOLD ? chipsMarkup(options, ctx) : '';
  const filter = count >= OPTION_FILTER_THRESHOLD
    ? `<div class="option-filter"${ctx.filterHidden ? ' hidden' : ''}>` +
      `<input type="search" class="option-filter-input" placeholder="Filter these ${count} options…" aria-label="Filter these launch options" />` +
      '<span class="option-filter-count" role="status" aria-live="polite"></span></div>'
    : '';
  return `<div class="options-head">
  <${h} class="options-title">Launch options <span class="options-head-count">${count}</span></${h}>
  ${legend ? `<ul class="risk-legend" aria-label="Risk levels">${legend}</ul>` : ''}
  ${filter}
  ${chips}
</div>`;
}
