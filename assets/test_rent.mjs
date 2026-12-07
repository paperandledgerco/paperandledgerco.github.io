import {rentRoll} from './rent.js';
const near = (a, b, e = 0.005) => Math.abs(a - b) <= e;
let fail = 0, n = 0; const ok = (c, m) => {n++; if (!c) {fail++; console.log('FAIL', m);}};
// 1. hand-checked example (the page's starting numbers), counted to June (6)
let r = rentRoll({asOf: 6, units: [
  {name: 'Unit A', rent: 1200, from: 1, to: '', collected: 7200},  // 6 months due 7200, paid in full
  {name: 'Unit B', rent: 950, from: 1, to: '', collected: 4750},   // 6 due 5700, short 950
  {name: 'Unit C', rent: 1100, from: 3, to: '', collected: 4400},  // vacant Jan-Feb: 4 due 4400, vacancy 2200
]});
ok(near(r.totals.due, 17300) && near(r.totals.collected, 16350) && near(r.totals.short, 950), 'example totals');
ok(near(r.totals.potential, 19500) && near(r.totals.vacancyLoss, 2200), 'potential + vacancy');
ok(near(r.totals.collectionRate, 16350 / 17300) && near(r.totals.economicOccupancy, 16350 / 19500), 'rates');
ok(r.behind.length === 1 && r.behind[0] === 'Unit B', 'behind list');
// 2. move-out: occupied Jan-Mar, counted to Dec -> 3 months due
r = rentRoll({asOf: 12, units: [{rent: 1000, from: 1, to: 3, collected: 3000}]});
ok(r.rows[0].months === 3 && near(r.rows[0].vacancyLoss, 9000) && r.rows[0].name === 'Unit 1', 'move-out');
// 3. move-in after the as-of month -> nothing due yet
r = rentRoll({asOf: 4, units: [{rent: 800, from: 7, collected: 0}]});
ok(r.rows[0].months === 0 && r.totals.due === 0 && r.totals.collectionRate === null, 'future move-in');
// 4. prepaid tenant counts as ahead, not short
r = rentRoll({asOf: 2, units: [{rent: 500, collected: 1500}]});
ok(near(r.totals.ahead, 500) && r.totals.short === 0 && r.behind.length === 0, 'prepaid');
// 5. blank rows skipped; guards
r = rentRoll({asOf: 3, units: [{rent: 700, collected: 2100}, {name: 'x', rent: '', collected: ''}]});
ok(r.rows.length === 1, 'blank row skipped');
ok(rentRoll({asOf: 0, units: [{rent: 1}]}).error, 'as-of 0 refused');
ok(rentRoll({asOf: 13, units: [{rent: 1}]}).error, 'as-of 13 refused');
ok(rentRoll({asOf: 3, units: [{rent: -1, collected: 0}]}).error, 'negative refused');
ok(rentRoll({asOf: 3, units: [{rent: 'abc', collected: 0}]}).error, 'non-number refused');
ok(rentRoll({asOf: 3, units: [{rent: 100, from: 5, to: 2}]}).error, 'move-out before move-in refused');
ok(rentRoll({asOf: 3, units: [{rent: '', collected: ''}]}).error, 'all blank refused');
// 6. properties: totals add up; due = rent x months; due + vacancy = potential; short - ahead = due - collected
for (let i = 0; i < 2000; i++) {
  const asOf = 1 + Math.floor(Math.random() * 12);
  const units = Array.from({length: 1 + Math.floor(Math.random() * 6)}, () => {
    const from = 1 + Math.floor(Math.random() * 12), to = from + Math.floor(Math.random() * (13 - from));
    return {rent: Math.round(Math.random() * 300000) / 100, from, to: Math.random() < 0.5 ? '' : to, collected: Math.round(Math.random() * 3000000) / 100};
  });
  const q = rentRoll({asOf, units}), t = q.totals;
  const rowsOk = q.rows.every((x) => near(x.due, x.rent * x.months, 1e-6) && near(x.due + x.vacancyLoss, x.potential, 1e-6) && x.months >= 0 && x.months <= asOf);
  ok(!q.error && rowsOk && near(t.short - t.ahead, t.due - t.collected, 1e-4) && t.vacancyLoss >= -1e-9 &&
     (t.potential === 0 || near(t.economicOccupancy, t.collected / t.potential, 1e-9)), 'property ' + JSON.stringify({asOf, units}));
}
console.log(fail ? `${fail} failures of ${n}` : `all rent tests passed (${n} checks)`); process.exit(fail ? 1 : 0);
