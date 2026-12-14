// Pure logic (no vscode import) so it can be tested with plain node.
'use strict';

const DEFAULT_PAIRS = [
  { off: 'false', on: 'true' },
  { off: 'False', on: 'True' },
];

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/**
 * pairs: [{off, on}]; mode:
 *  'definition': only a variable definition on its own line: `#let x = true`, `let x = true;`,
 *                `const x = false`, `X = True`, `x: bool = True`
 *  'value':      after = : ( , or a list's [  (x = true, "a": false, f(true), [true]); not after name[
 *  'anywhere':   every whole word
 */
function buildMatcher(pairs, mode) {
  const map = new Map(); // word -> { on, other }
  for (const p of pairs || []) {
    if (!p || typeof p.off !== 'string' || typeof p.on !== 'string') continue;
    const off = p.off.trim(), on = p.on.trim();
    if (!off || !on || off === on) continue;
    if (!map.has(off)) map.set(off, { on: false, other: on });
    if (!map.has(on)) map.set(on, { on: true, other: off });
  }
  if (!map.size) return null;
  const words = [...map.keys()].sort((a, b) => b.length - a.length).map(escapeRe).join('|');
  // `[` counts only when it opens a list (`= [true`), not a Typst content block (`#smallcaps[True]`)
  let pre = '(?<=(?:[=:(,]|(?<![\\w)\\]])\\[)[ \\t]*)', post = '';
  if (mode === 'anywhere') pre = '';
  if (mode === 'definition') {
    pre = '(?<=^[ \\t]*(?:#?(?:let|const|var|val|final)[ \\t]+)?[A-Za-z_][\\w-]*(?:[ \\t]*:[ \\t]*[\\w.\\[\\]<>]+)?[ \\t]*=[ \\t]*)';
    post = '(?=[ \\t;]*(?:$|\\/\\/|\\/\\*|#|--|%))';
  }
  return { re: new RegExp(`${pre}(?<![\\w$])(?:${words})(?![\\w$])${post}`, 'g'), map };
}

// A match is skipped when the text before it on the line looks like a comment.
const COMMENT_BEFORE = /\/\/|\/\*|^\s*#(\s|$)|^\s*(--|%|;)/;

/** returns [{line, start, end, word, on, other}] (start/end = character offsets) */
function findToggles(text, matcher) {
  const out = [];
  if (!matcher) return out;
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    matcher.re.lastIndex = 0;
    let m;
    while ((m = matcher.re.exec(line))) {
      if (COMMENT_BEFORE.test(line.slice(0, m.index))) break;
      const info = matcher.map.get(m[0]);
      out.push({ line: i, start: m.index, end: m.index + m[0].length, word: m[0], on: info.on, other: info.other });
    }
  }
  return out;
}

module.exports = { DEFAULT_PAIRS, buildMatcher, findToggles };
