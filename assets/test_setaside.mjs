import {setAside} from './setaside.js';
const near = (a, b, e = 0.005) => Math.abs(a - b) <= e;
let fail = 0, n = 0; const ok = (c, m) => {n++; if (!c) {fail++; console.log('FAIL', m);}};
// 1. the R2 Short's fictional example: profit $27,853.60, 25%, $3,800 set aside -> $6,963.40 target, $3,163.40 still
let r = setAside({income: 27853.60, ratePct: 25, setAsideSoFar: 3800});
ok(near(r.target, 6963.40) && near(r.still, 3163.40) && r.ahead === 0 && near(r.covered, 3800 / 6963.40), 'short example');
// 2. income minus expenses, catch-up per week
r = setAside({income: 12000, expenses: 2000, ratePct: 30, setAsideSoFar: 1000, weeksLeft: 4});
ok(near(r.profit, 10000) && near(r.target, 3000) && near(r.still, 2000) && near(r.perWeek, 500), 'expenses + weekly');
// 3. ahead of target
r = setAside({income: 4000, ratePct: 25, setAsideSoFar: 1500}); ok(r.still === 0 && near(r.ahead, 500) && r.covered === 1 && r.perWeek === null, 'ahead');
// 4. a loss: nothing to set aside
r = setAside({income: 1000, expenses: 1500, ratePct: 25}); ok(r.target === 0 && r.still === 0 && near(r.profit, -500) && r.covered === 1, 'loss');
// 5. fractional weeks round down (2.5 weeks -> 2)
r = setAside({income: 4000, ratePct: 25, weeksLeft: 2.5}); ok(near(r.perWeek, 500), 'fractional weeks');
// 6. guards
ok(setAside({income: 1, ratePct: 0}).error, 'zero rate refused'); ok(setAside({income: 1, ratePct: 101}).error, '>100% refused');
ok(setAside({income: -1, ratePct: 25}).error, 'negative refused'); ok(setAside({income: 'x', ratePct: 25}).error, 'non-number refused');
// 7. properties: still - ahead == target - paid; still and ahead never both positive
for (let i = 0; i < 2000; i++) {
  const p = {income: Math.random() * 50000, expenses: Math.random() * 20000, ratePct: 1 + Math.random() * 60, setAsideSoFar: Math.random() * 8000};
  const q = setAside(p); ok(near(q.still - q.ahead, q.target - p.setAsideSoFar, 1e-6) && !(q.still > 0 && q.ahead > 0), 'property');
}
console.log(fail ? `${fail} failures of ${n}` : `all set-aside tests passed (${n} checks)`); process.exit(fail ? 1 : 0);
