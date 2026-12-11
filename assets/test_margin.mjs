import {quote} from './margin.js';
const near = (a, b, e = 0.005) => Math.abs(a - b) <= e;
let fail = 0; const ok = (c, m) => {if (!c) {fail++; console.log('FAIL', m);}};
// 1. the video example: cost 155.091 (workbook Quote!B33), 40% -> 258.485 (Quote!B34), markup 217.127 -> 28.57%
let q = quote({hours: 1, wage: 155.091, marginPct: 40});
ok(near(q.cost, 155.091) && near(q.price, 258.49, 1e-9) && near(q.markupPrice, 217.1274) && near(q.markupMargin, 0.285714, 1e-5) && q.realMargin >= 0.4 - 1e-12, 'video example');
// 1b. the figure SHOWN in the video ($155.09) must give the same $258.49 (half-up rounding gave $258.48)
q = quote({hours: 1, wage: 155.09, marginPct: 40}); ok(near(q.price, 258.49, 1e-9) && q.realMargin >= 0.4, 'shown cost 155.09 -> 258.49');
// 2. workbook inputs: 6.35 h x $18 x 1.12 burden = 128.016; supplies 15.875; travel 11.2 -> cost 155.091
q = quote({hours: 6.35, wage: 18, burdenPct: 12, supplies: 15.875, travel: 11.2, marginPct: 40});
ok(near(q.labor, 128.016) && near(q.cost, 155.091), 'workbook cost');
// 3. rounding up to $5
q = quote({hours: 2, wage: 20, supplies: 5, travel: 5, marginPct: 30, roundTo: 5});
ok(near(q.cost, 50) && near(q.price, 75) && near(q.profit, 25), 'rounding: 50/0.7=71.43 -> 75');
q = quote({hours: 3, wage: 20, marginPct: 40, roundTo: 5}); ok(near(q.price, 100), 'exact multiple stays 100');
// 4. zero margin = cost; markup equals margin price when margin 0
q = quote({hours: 1, wage: 30, marginPct: 0}); ok(near(q.price, 30) && near(q.gap, 0), 'zero margin');
// 5. guards
ok(quote({hours: 1, wage: 30, marginPct: 100}).error, 'margin 100 refused');
ok(quote({hours: 0, wage: 30, marginPct: 20}).error, 'hours 0 refused');
ok(quote({hours: 1, wage: 'x', marginPct: 20}).error, 'non-number refused');
ok(quote({hours: 1, wage: -5, marginPct: 20}).error, 'negative refused');
// 6. random property checks: margin price always keeps the target margin (before rounding)
for (let i = 0; i < 2000; i++) {
  const m = Math.random() * 90, c = {hours: 0.5 + Math.random() * 10, wage: Math.random() * 60, supplies: Math.random() * 30, travel: Math.random() * 30, marginPct: m};
  const r = quote(c); ok(r.realMargin >= m / 100 - 1e-12 && r.price - r.cost / (1 - m / 100) < 0.01 + 1e-9 && r.markupMargin <= m / 100 + 1e-12 && r.gap >= -1e-9, 'property ' + JSON.stringify(c));
}
console.log(fail ? `${fail} failures` : 'all margin tests passed (2010 checks)'); process.exit(fail ? 1 : 0);
