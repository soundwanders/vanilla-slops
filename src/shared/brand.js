/**
 * The cook: the logo and every icon link, named once for the homepage and the
 * server-rendered pages. The images are drawn by scripts/art/cook.py.
 *
 * The logo is pixel art. A browser takes the first srcset candidate at or
 * above the screen's density and shrinks it, which is lossless only for a
 * whole multiple of the drawing: a 40 shown at 110% zoom (35px) dropped a
 * fifth of its rows. So the srcset offers 32, 64 and 96 alone, and a density
 * of exactly 1.25 or 1.5 (a scaled screen, or 125%/150% zoom on a 1x one),
 * where a 64 shrunk would double the wrong rows, gets the image drawn for it
 * through a media query that matches that density and nothing near it.
 * /brand/ is cached immutable, so a redrawn cook ships in /brand/v2/, never
 * over these files.
 */

const BRAND = '/brand/v1';

export const LOGO_SRC = `${BRAND}/cook-32.png`;

export const LOGO_SRCSET = [[32, '1x'], [64, '2x'], [96, '3x']]
  .map(([size, density]) => `${BRAND}/cook-${size}.png ${density}`).join(', ');

export const LOGO_EXACT = [1.25, 1.5].map((density) => ({ density, src: `${BRAND}/cook-${32 * density}.png` }));

const exactSource = ({ density, src }) => `<source media="(min-resolution: ${density - 0.001}dppx) and (max-resolution: ${density + 0.001}dppx)" srcset="${src} ${density}x" />`;

/** The logo as one <picture>. alt and className are trusted literals, never user input. */
export function logoHTML({ alt, className }) {
  const cls = className ? ` class="${className}"` : '';
  return `<picture>${LOGO_EXACT.map(exactSource).join('')}`
    + `<img src="${LOGO_SRC}" srcset="${LOGO_SRCSET}" alt="${alt}"${cls} width="32" height="32" decoding="async" />`
    + '</picture>';
}

export const ICON_LINKS = [
  `<link rel="icon" href="${BRAND}/favicon.ico" sizes="48x48" />`,
  `<link rel="icon" type="image/png" sizes="32x32" href="${BRAND}/favicon-32.png" />`,
  `<link rel="icon" type="image/png" sizes="16x16" href="${BRAND}/favicon-16.png" />`,
  `<link rel="apple-touch-icon" href="${BRAND}/apple-touch-icon.png" />`,
];
