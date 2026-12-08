/**
 * The header's "Guides" menu: the three explainer pages, in one disclosure,
 * rendered once for the homepage (index.html holds the output of
 * navMenuHTML() byte for byte, navMenu.test.js) and every server page.
 *
 * A native <details>, so it opens and closes with no script at all; the
 * deferred /nav-menu.js only adds Escape, click-outside and focus-out to
 * close it. Not an ARIA menu: it is a list of links behind a button.
 */

const ICON = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const NAV_PAGES = [
  {
    key: 'guide',
    href: '/steam-launch-options',
    title: 'Steam Launch Options, Explained',
    description: 'What they are, how to set one, and %command% on Linux',
    icon: ICON('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'),
  },
  {
    key: 'catalog',
    href: '/catalog',
    title: 'The Bedrock',
    description: 'Every option we publish, by how many games it reaches',
    icon: ICON('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'),
  },
  {
    key: 'how-it-works',
    href: '/how-it-works',
    title: 'How it works',
    description: 'Where each option comes from, and how it is rated',
    icon: ICON('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
  },
];

const CHEVRON = '<svg class="nav-menu-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

/**
 * @param {{ current?: 'guide' | 'catalog' | 'how-it-works' }} [opts] the page being shown, if it is one of the three
 * @returns {string}
 */
export function navMenuHTML({ current } = {}) {
  const items = NAV_PAGES.map(({ key, href, title, description, icon }) => {
    const here = key === current;
    return `<li><a href="${href}"${here ? ' aria-current="page"' : ''}>`
      + `<span class="nav-icon">${icon}</span>`
      + `<span class="nav-text"><span class="nav-title">${title}${here ? '<span class="nav-here">You\'re here</span>' : ''}</span>`
      + `<span class="nav-desc">${description}</span></span></a></li>`;
  }).join('');
  return '<details class="nav-menu">'
    + `<summary class="nav-menu-button">Guides${CHEVRON}</summary>`
    + `<div class="nav-panel"><ul>${items}</ul></div>`
    + '</details>';
}
