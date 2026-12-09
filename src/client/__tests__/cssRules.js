// Small CSS readers for the stylesheet tests. Not a parser: enough for the
// flat, hand-written rules in src/client/styles (no strings holding braces).

/** The text with its comments removed. */
export const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/** Each @media block whose prelude matches `re`, as [prelude, body] pairs. */
export function mediaBlocks(text, re) {
  const out = [];
  const at = /@media([^{]*)\{/g;
  let m;
  while ((m = at.exec(text))) {
    let depth = 1;
    let i = at.lastIndex;
    while (depth && i < text.length) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') depth--;
      i++;
    }
    if (re.test(m[1])) out.push([m[1], text.slice(at.lastIndex, i - 1)]);
  }
  return out;
}

/** The text with every @media block matching `re` cut out. */
export function without(text, re) {
  let t = text;
  for (const [prelude, body] of mediaBlocks(text, re)) t = t.replace(`@media${prelude}{${body}}`, '');
  return t;
}

/** Every rule as [selector, body], at any depth. */
export const rules = (text) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
