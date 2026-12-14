import {bid} from './bid.js';
const near = (a, b, e = 0.005) => Math.abs(a - b) <= e;
let fail = 0, n = 0; const ok = (c, m) => {n++; if (!c) {fail++; console.log('FAIL', m);}};
// 1. Known answer: the shipped workbook EXAMPLE (fictional Harbor St office), values read back from Microsoft Excel
//    (products/commercial_cleaning_bid_production_rate_workbook/EXCEL_QA_2026-12-13.md).
const EX = {areas: [{sqft: 6000, rate: 4000, visits: 5}, {sqft: 2000, rate: 3000, visits: 5}, {sqft: 800, rate: 1000, visits: 5},
  {sqft: 500, rate: 1500, visits: 5}, {sqft: 1700, rate: 5000, visits: 5}, {sqft: 1500, rate: 3500, visits: 2}],
  visitsPerWeek: 5, periodicHoursPerYear: 6 * 4 + 10 * 2 + 4 * 4, wage: 17, burdenPct: 15, suppliesPerHour: 1.8,
  milesOneWay: 9, costPerMile: 0.7, overheadPct: 10, marginPct: 20, roundTo: 25, minBid: 400, clientBudget: 2700};
let r = bid(EX);
ok(near(r.weeklyHours, 19.057142857), 'weekly hours 19.06');
ok(near(r.hours, 87.58095238), 'monthly hours 87.58');
ok(near(r.labor, 1712.207619), 'labor 1712.21');
ok(near(r.supplies, 157.6457143), 'supplies 157.65');
ok(near(r.travel, 273), 'travel 273');
ok(near(r.overhead, 214.2853333), 'overhead 214.29');
ok(near(r.cost, 2357.138667), 'cost 2357.14');
ok(near(r.raw, 2946.423333), 'raw price 2946.42');
ok(r.price === 2950, 'bid 2950');
ok(near(r.profit, 592.8613333), 'profit 592.86');
ok(near(r.budgetMargin, 0.126985679, 1e-6), 'budget margin 12.7%');
ok(r.budgetGap === -250, 'budget minus bid -250');
ok(r.sqft === 12500 && near(r.perSqft, 0.236), 'area + per sq ft');
ok(near(r.annual, 35400) && near(r.hoursPerNight, 19.057142857 / 5), 'annual + per night');
// 2. Area visits default to the service nights when left blank
r = bid({...EX, areas: [{sqft: 4000, rate: 2000, visits: ''}], periodicHoursPerYear: 0, milesOneWay: 0, clientBudget: 0, overheadPct: 0, burdenPct: 0, suppliesPerHour: 0, roundTo: 0, minBid: 0, marginPct: 0});
ok(near(r.weeklyHours, 10) && near(r.hours, 10 * 52 / 12) && near(r.price, 10 * 52 / 12 * 17), 'blank visits = nights, zero margin');
ok(r.budgetMargin === null && r.budgetGap === null, 'no budget -> null');
// 3. Minimum bid applies to tiny jobs
r = bid({...EX, areas: [{sqft: 500, rate: 2500, visits: 1}], visitsPerWeek: 1, periodicHoursPerYear: 0, milesOneWay: 0});
ok(r.price === 400 && r.minApplied, 'minimum bid applied');
// 4. Rounding: exact multiples stay, others go up
r = bid({areas: [{sqft: 1000, rate: 1000, visits: 3}], visitsPerWeek: 3, wage: 12, marginPct: 0, roundTo: 2}); // 13 h x 12 = 156
ok(near(r.hours, 13) && r.price === 156, 'exact multiple not bumped');
r = bid({areas: [{sqft: 1000, rate: 1000, visits: 3}], visitsPerWeek: 3, wage: 12, marginPct: 0, roundTo: 50});
ok(r.price === 200, 'rounded up to 50');
// 5. Periodic work only (no daily areas)
r = bid({areas: [], visitsPerWeek: 1, periodicHoursPerYear: 120, wage: 20, marginPct: 50});
ok(near(r.hours, 10) && near(r.price, 400) && r.perSqft === null, 'periodic only');
// 6. Guards
ok(bid({...EX, marginPct: 100}).error, 'margin 100% refused');
ok(bid({...EX, visitsPerWeek: 0}).error, '0 nights refused');
ok(bid({...EX, visitsPerWeek: 8}).error, '8 nights refused');
ok(bid({...EX, wage: 0}).error, 'zero wage refused');
ok(bid({...EX, areas: [{sqft: 100, rate: 0}]}).error, 'zero production rate refused');
ok(bid({...EX, areas: [{sqft: 100, rate: 100, visits: 9}]}).error, '9 visits refused');
ok(bid({...EX, areas: [{sqft: -5, rate: 100}]}).error, 'negative area refused');
ok(bid({...EX, wage: 'abc'}).error, 'non-number refused');
ok(bid({...EX, areas: [], periodicHoursPerYear: 0}).error, 'empty bid refused');
// 7. Properties: price >= cost/(1-m) and >= min bid; real margin >= target when no rounding/min distortion pushes it lower
for (let i = 0; i < 2000; i++) {
  const p = {areas: [{sqft: Math.random() * 20000, rate: 500 + Math.random() * 6000, visits: 1 + Math.floor(Math.random() * 7)}],
    visitsPerWeek: 1 + Math.floor(Math.random() * 7), periodicHoursPerYear: Math.random() * 100, wage: 10 + Math.random() * 20,
    burdenPct: Math.random() * 30, suppliesPerHour: Math.random() * 3, milesOneWay: Math.random() * 30, costPerMile: Math.random(),
    overheadPct: Math.random() * 25, marginPct: Math.random() * 60, roundTo: [0, 5, 25, 50][i % 4], minBid: Math.random() * 600};
  const q = bid(p);
  ok(!q.error && q.price + 1e-6 >= q.raw - 0.005 && q.price >= p.minBid - 1e-9 && q.realMargin >= p.marginPct / 100 - 1e-4, 'property ' + JSON.stringify(p));
}
console.log(fail ? `${fail} failures of ${n}` : `all commercial bid tests passed (${n} checks)`); process.exit(fail ? 1 : 0);
