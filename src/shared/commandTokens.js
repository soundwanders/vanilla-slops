/**
 * Reading a launch option's command: whether it only works on Linux, and how
 * to tint it for display. Shared by the server's ranking, the server-rendered
 * pages and the homepage, so the three cannot disagree.
 *
 * Isomorphic and dependency-free, like everything in src/shared/.
 */

const ENV_ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const WRAPPED = '%command%';

/**
 * True when the command does nothing on Windows: an environment variable
 * (`PROTON_NO_ESYNC=1`, `DXVK_HUD=fps`) or a wrapper around the game
 * (`gamemoderun %command%`). Steam runs launch options through a shell only on
 * Linux, which is what makes both forms work there.
 *
 * Decided from the command's shape, never from the Proton-Deck category. On
 * 2026-11-28, 32 of the 109 options tagged Proton-Deck were plain game flags
 * (`-nomoviestartup`, `-vrmode`) that a ProtonDB report happened to mention,
 * and they work everywhere. No option of this shape lacked the tag.
 *
 * @param {string|null|undefined} command
 * @returns {boolean}
 */
export function isLinuxOnly(command) {
  if (typeof command !== 'string' || command === '') return false;
  return ENV_ASSIGNMENT.test(command) || command.includes(WRAPPED);
}

/**
 * The command as tinted HTML: the flag or variable name (`tk-key`), its value
 * (`tk-val`), and `%command%` dimmed (`tk-wrap`). Whitespace is kept exactly,
 * so the visible text is the command, character for character; what is copied
 * comes from data-command and never from this markup.
 *
 * @param {string} text - The command as it will be pasted.
 * @param {(s: string) => string} escapeHtml - The caller's escaper.
 * @returns {string}
 */
export function tintCommandHTML(text, escapeHtml) {
  const span = (cls, s) => `<span class="${cls}">${escapeHtml(s)}</span>`;
  const keyed = (token) => {
    const eq = token.indexOf('=');
    if (eq <= 0) return span('tk-key', token);
    const value = token.slice(eq + 1);
    return `${span('tk-key', token.slice(0, eq))}=${value ? span('tk-val', value) : ''}`;
  };

  // The first word is always a key: a flag, a variable, or a wrapper tool
  // (`gamemoderun`) that names what the line runs.
  let first = true;
  return String(text ?? '').split(/(\s+)/).map((part) => {
    if (part === '') return '';
    if (/^\s+$/.test(part)) return part;
    const lead = first;
    first = false;
    if (part === WRAPPED) return span('tk-wrap', part);
    if (lead || ENV_ASSIGNMENT.test(part) || part.startsWith('-') || part.startsWith('+')) return keyed(part);
    return span('tk-val', part);
  }).join('');
}
