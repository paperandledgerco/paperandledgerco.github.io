import {compare} from './booth.js';
const near = (a, b, e = 0.005) => Math.abs(a - b) <= e;
let fail = 0, n = 0; const ok = (c, m) => {n++; if (!c) {fail++; console.log('FAIL', m);}};
// 1. hand-checked example: $1,500/week services, 45% commission, $250 rent, $90 costs
let r = compare({services: 1500, commissionPct: 45, rent: 250, costs: 90});
ok(near(r.commissionPay, 675) && near(r.boothKeep, 1160) && near(r.diff, 485) && r.better === 'booth', 'example');
ok(near(r.breakEven, 340 / 0.55) && near(r.rentPct, 250 / 1500), 'break-even 618.18, rent 16.7%');
// 2. low revenue: commission wins
r = compare({services: 500, commissionPct: 50, rent: 250, costs: 50}); ok(near(r.commissionPay, 250) && near(r.boothKeep, 200) && r.better === 'commission', 'low revenue');
// 3. exactly at break-even both are equal
r = compare({services: 600, commissionPct: 50, rent: 250, costs: 50}); ok(near(r.diff, 0) && r.better === 'same' && near(r.breakEven, 600), 'break-even equal');
// 4. product/backbar charge 10% of commission
r = compare({services: 1000, commissionPct: 40, rent: 200, costs: 0, salonCostsPct: 10}); ok(near(r.commissionPay, 360) && near(r.breakEven, 200 / 0.64), 'backbar');
// 5. guards
ok(compare({services: 1000, commissionPct: 0, rent: 1}).error, 'zero commission refused');
ok(compare({services: 1000, commissionPct: 120, rent: 1}).error, '>100% refused');
ok(compare({services: -1, commissionPct: 40, rent: 1}).error, 'negative refused');
ok(compare({services: 'x', commissionPct: 40, rent: 1}).error, 'non-number refused');
ok(compare({services: 0, commissionPct: 40, rent: 100}).rentPct === null, 'no services -> no rent %');
// 6. properties: at break-even revenue the two take-homes are equal; above it booth wins, below it commission wins
for (let i = 0; i < 2000; i++) {
  const p = {commissionPct: 20 + Math.random() * 60, rent: Math.random() * 500, costs: Math.random() * 200, salonCostsPct: Math.random() * 20};
  const be = compare({...p, services: 100}).breakEven;
  const at = compare({...p, services: be}), hi = compare({...p, services: be * 1.1 + 1}), lo = compare({...p, services: be * 0.9});
  ok(near(at.diff, 0, 1e-6) && hi.diff > 0 && (be === 0 || lo.diff < 0), 'property ' + JSON.stringify(p));
}
console.log(fail ? `${fail} failures of ${n}` : `all booth tests passed (${n} checks)`); process.exit(fail ? 1 : 0);
