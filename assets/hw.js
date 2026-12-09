// Handwriting practice sheet planner (pure logic, no DOM). Units: millimetres.
// Row = ascender band (g) + x-height band (g) + descender band (0.8 g) + gap.
export const SIZES = {
  large: {g: 9, label: 'Large (beginners)'},
  medium: {g: 6.5, label: 'Medium'},
  small: {g: 4.5, label: 'Everyday small'},
};
export const PAGE = {width: 180, height: 245};   // printable area that fits both US Letter and A4 at 100%
export const FAMILIES = [
  {id: 'round', label: 'c a d g o q', text: 'c a d g o q', note: 'All start with the same counter-clockwise curve.'},
  {id: 'down', label: 'i j l t', text: 'i j l t', note: 'Straight pull-down strokes.'},
  {id: 'hump', label: 'n m h r b p', text: 'n m h r b p', note: 'Down, then back up into a hump.'},
  {id: 'slant', label: 'v w x y z k', text: 'v w x y z k', note: 'Diagonal strokes.'},
  {id: 'odd', label: 'e f s u', text: 'e f s u', note: 'The ones that do not fit a family.'},
];
const MAX = 40;

export function sanitize(text) {
  const t = String(text ?? '').replace(/[<>&"'`\\]/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, MAX).trim();
  return t || FAMILIES[0].text;
}

export function rowHeight(g) { return +(g * 2.8 + g * 0.9).toFixed(3); }   // 2.8 g of guides + 0.9 g gap

// Plan one sheet: 1 model row, `trace` grey rows, the rest blank rows (one faint starter letter).
export function plan({text, size = 'large', trace = 2} = {}) {
  const s = SIZES[size];
  if (!s) return {error: 'Unknown size'};
  const tr = Math.max(0, Math.min(6, Math.floor(Number(trace))));
  if (!Number.isFinite(tr)) return {error: 'Trace rows must be a number'};
  const t = sanitize(text), rh = rowHeight(s.g);
  const total = Math.floor(PAGE.height / rh);
  const rows = [{kind: 'model', text: t}];
  for (let i = 0; i < Math.min(tr, total - 1); i++) rows.push({kind: 'trace', text: t});
  while (rows.length < total) rows.push({kind: 'blank', text: t.split(' ')[0]});
  return {g: s.g, rowHeight: rh, rows, text: t, usedHeight: +(rows.length * rh).toFixed(3)};
}

// Repeat the text across a row: `measure(str)` returns its width in mm at the chosen size.
export function fill(text, width, measure) {
  const unit = text, sep = '   ';
  if (measure(unit) > width) {               // too long for one row: cut words from the end
    const w = unit.split(' ');
    while (w.length > 1 && measure(w.join(' ')) > width) w.pop();
    let s = w.join(' ');
    while (s.length > 1 && measure(s) > width) s = s.slice(0, -1);   // one very long word
    return s;
  }
  let out = unit;
  while (measure(out + sep + unit) <= width) out += sep + unit;
  return out;
}
