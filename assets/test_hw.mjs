// node assets/test_hw.mjs  -> exits 1 on any failure
import {plan, sanitize, fill, rowHeight, SIZES, PAGE, FAMILIES} from './hw.js';
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };

// sanitize
ok(sanitize('') === FAMILIES[0].text, 'empty -> default family');
ok(sanitize(null) === FAMILIES[0].text, 'null -> default');
ok(sanitize('<script>x</script>') === 'scriptx/script', 'strips < > ' + sanitize('<script>x</script>'));
ok(!/[<>"'&]/.test(sanitize('a"b\'c&d<e>')), 'no html chars');
ok(sanitize('a'.repeat(100)).length === 40, 'max 40 chars');
ok(sanitize('  hello \n\t world ') === 'hello world', 'whitespace collapsed');

// plan: every size fits the page, counts are right
for (const size of Object.keys(SIZES)) {
  for (const trace of [0, 1, 2, 3, 6, 99, -5, '2']) {
    const p = plan({text: 'abc', size, trace});
    ok(!p.error, `${size}/${trace} no error`);
    ok(p.usedHeight <= PAGE.height + 1e-9, `${size}/${trace} fits page ${p.usedHeight}`);
    ok(p.usedHeight + p.rowHeight > PAGE.height, `${size}/${trace} page filled (no room for another row)`);
    ok(p.rows[0].kind === 'model', `${size} first row is the model`);
    const t = Math.max(0, Math.min(6, Math.floor(Number(trace))));
    const traces = p.rows.filter((r) => r.kind === 'trace').length;
    ok(traces === Math.min(t, p.rows.length - 1), `${size}/${trace} trace rows ${traces}`);
    ok(p.rows.filter((r) => r.kind === 'blank').length === p.rows.length - 1 - traces, `${size}/${trace} blanks`);
    ok(Math.abs(p.rowHeight - SIZES[size].g * 3.7) < 1e-6, `${size} row height formula`);
  }
}
ok(plan({size: 'huge'}).error === 'Unknown size', 'bad size rejected');
ok(Number.isNaN(Number('x')) && plan({trace: 'x'}).error === 'Trace rows must be a number', 'bad trace rejected');
ok(plan({size: 'large'}).rows.length === Math.floor(245 / 33.3), 'large rows = 7');
ok(plan({size: 'small'}).rows.length === Math.floor(245 / rowHeight(4.5)), 'small rows');
ok(plan({text: 'hello world', trace: 1}).rows.at(-1).text === 'hello', 'blank row starter = first word');

// fill: monospace-like measure, 2 mm per char
const m = (s) => s.length * 2;
for (const [text, width] of [['c a d', 180], ['abc', 7], ['one two three four five six', 30], ['x', 1], ['supercalifragilistic', 10]]) {
  const r = fill(text, width, m);
  ok(m(r) <= width || r.length === 1, `fill fits: "${text}" in ${width} -> "${r}"`);
  ok(r.length > 0, 'fill not empty');
}
const r1 = fill('c a d', 180, m);
ok(m(r1 + '   c a d') > 180, 'fill uses the row (no room for one more repeat)');
ok(r1.startsWith('c a d'), 'fill starts with the text');

console.log(`${n - bad}/${n} passed`);
process.exit(bad ? 1 : 0);
