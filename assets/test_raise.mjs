import {raise, counter} from './raise.js';
const near = (a, b, e = 0.005) => Math.abs(a - b) <= e;
let fail = 0, n = 0; const ok = (c, m) => {n++; if (!c) {fail++; console.log('FAIL', m);}};
// 1. Counter-offer known answer: the shipped kit EXAMPLE (fictional), values read back from Microsoft Excel
//    (products/salary_negotiation_raise_kit/EXCEL_QA_2026-12-13.md): offer 78,000, +8%, round to 500, market high 92,000, 3%/yr.
let c = counter({offer: 78000, abovePct: 8, roundTo: 500, marketHigh: 92000, yearlyRaisePct: 3, walkAway: 76000});
ok(c.byPct === 84500 && c.suggested === 84500, 'counter 84,500');
ok(c.extra === 6500 && near(c.perMonth, 541.666667) && near(c.perPaycheck, 250), 'extra 6,500 / 541.67 / 250');
ok(near(c.fiveYear, 34509.382765, 0.01), '5-year 34,509');
ok(c.walkAway === 'meets' && c.overWalkAway === 2000 && !c.capped, 'walk-away meets');
// 2. Market high caps the counter; offer at/above high -> counter = offer
c = counter({offer: 90000, abovePct: 10, roundTo: 1000, marketHigh: 92000});
ok(c.byPct === 99000 && c.suggested === 92000 && c.capped, 'capped at market high');
c = counter({offer: 95000, abovePct: 5, marketHigh: 92000});
ok(c.suggested === 95000 && c.extra === 0 && c.atOrAboveHigh, 'never below the offer');
// 3. No rounding step rounds to whole dollars; 0% raise -> 5 x extra; walk-away below
c = counter({offer: 61234, abovePct: 7, yearlyRaisePct: 0, walkAway: 65000});
ok(c.byPct === Math.round(61234 * 1.07) && near(c.fiveYear, c.extra * 5) && c.walkAway === 'below' && c.overWalkAway === -3766, 'no step, 0% growth, below walk-away');
// 4. Exact multiple stays (80,000 x 1.05 = 84,000 with step 1,000)
ok(counter({offer: 80000, abovePct: 5, roundTo: 1000}).suggested === 84000, 'exact multiple kept');
// 5. Raise by percent, yearly salary
let r = raise({current: 70000, raisePct: 4, inflationPct: 3});
ok(near(r.newPay, 72800) && near(r.perYear, 2800) && near(r.perMonth, 233.333333) && near(r.perPaycheck, 107.692308), '4% of 70k');
ok(near(r.pct, 0.04, 1e-9) && near(r.realPct, 1.04 / 1.03 - 1, 1e-9) && near(r.keepPace, 72100), 'real raise + keep pace');
ok(near(r.perHour, 2800 / 2080), 'per hour at 40 h/week');
// 6. Raise from new pay, hourly
r = raise({current: 20, unit: 'hour', hoursPerWeek: 36, newPay: 21.5});
ok(near(r.pct, 0.075, 1e-9) && near(r.perHour, 1.5) && near(r.oldYear, 37440) && near(r.newYear, 40248) && near(r.perYear, 2808), 'hourly 20 -> 21.50 at 36 h');
// 7. New pay wins over percent when both are given; a pay cut is shown as negative
r = raise({current: 50000, raisePct: 10, newPay: 52000}); ok(near(r.pct, 0.04, 1e-9), 'new pay wins');
r = raise({current: 50000, newPay: 48000}); ok(r.perYear === -2000 && near(r.pct, -0.04, 1e-9), 'pay cut negative');
// 8. Real raise below zero when inflation beats the raise
r = raise({current: 60000, raisePct: 2, inflationPct: 4}); ok(r.realPct < 0 && near(r.realPct, 1.02 / 1.04 - 1, 1e-9), 'raise below inflation');
// 9. Guards
ok(raise({current: 0, raisePct: 3}).error, 'zero pay refused'); ok(raise({current: 50000}).error, 'no raise given refused');
ok(raise({current: 20, unit: 'hour', hoursPerWeek: 0, raisePct: 3}).error, 'hourly needs hours');
ok(raise({current: 'x', raisePct: 3}).error, 'non-number refused'); ok(raise({current: 5e4, raisePct: -100}).error, '-100% refused');
ok(counter({offer: 0, abovePct: 5}).error, 'zero offer refused'); ok(counter({offer: 5e4, abovePct: -1}).error, 'negative % refused');
// 10. Properties
for (let i = 0; i < 2000; i++) {
  const p = {offer: 30000 + Math.random() * 200000, abovePct: Math.random() * 25, roundTo: [0, 100, 500, 1000][i % 4],
    marketHigh: i % 3 ? 0 : 30000 + Math.random() * 250000, yearlyRaisePct: Math.random() * 8};
  const q = counter(p);
  ok(q.suggested >= p.offer - 1e-9 && (p.marketHigh === 0 || q.suggested <= Math.max(p.offer, p.marketHigh) + 1e-9)
    && (p.roundTo === 0 || p.marketHigh || Math.abs(q.suggested / p.roundTo - Math.round(q.suggested / p.roundTo)) < 1e-9)
    && q.fiveYear >= q.extra * 5 - 1e-6, 'counter property');
  const cur = 10 + Math.random() * 150000, pct = Math.random() * 20;
  const rr = raise({current: cur, raisePct: pct});
  ok(near(rr.newPay, cur * (1 + pct / 100), 1e-6) && near(rr.perMonth * 12, rr.perYear, 1e-6), 'raise property');
}
console.log(fail ? `${fail} failures of ${n}` : `all raise/counter tests passed (${n} checks)`); process.exit(fail ? 1 : 0);
