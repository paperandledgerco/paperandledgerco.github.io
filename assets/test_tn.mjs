import {offer, compare} from './tn.js';
const near = (a, b, e = 0.005) => Math.abs(a - b) <= e;
let fail = 0, n = 0; const ok = (c, m) => {n++; if (!c) {fail++; console.log('FAIL', m);}};
// 1. Known answers: the shipped workbook EXAMPLE offers 1-3 (fictional), values read back from Microsoft Excel
//    (products/travel_nurse_contract_compare_tax_home_tracker/EXCEL_QA_2026-12-13.md).
const A = {weeks: 13, hours: 36, rate: 28, otHours: 4, otRate: 42, housing: 1150, meals: 420, bonus: 1000, travelPay: 600, insurance: 55, myHousing: 350, otherCosts: 90, travelCost: 450, unpaidWeeks: 1};
const B = {weeks: 13, hours: 36, rate: 41, otHours: 0, otRate: 0, housing: 800, meals: 300, bonus: 2000, travelPay: 500, insurance: 60, myHousing: 480, otherCosts: 120, travelCost: 600, unpaidWeeks: 2};
const C = {weeks: 13, hours: 48, rate: 31.5, otHours: 0, otRate: 0, housing: 900, meals: 350, bonus: 0, travelPay: 400, insurance: 50, myHousing: 300, otherCosts: 80, travelCost: 300, unpaidWeeks: 0};
let a = offer(A), b = offer(B), c = offer(C);
ok(near(a.net, 30413) && a.weeksCounted === 14 && near(a.netPerWeek, 2172.357143), 'offer 1 net 30,413 / 14 = 2,172.36');
ok(near(b.weekly, 2576) && b.paidHours === 36 && near(b.blended, 71.555556), 'offer 2 weekly 2,576, blended 71.56');
ok(near(c.weekly, 2762) && c.paidHours === 48 && near(c.blended, 57.541667), 'offer 3 weekly 2,762, blended 57.54');
ok(near(c.net, 30416) && c.weeksCounted === 13 && near(c.netPerWeek, 2339.692308), 'offer 3 net 30,416 / 13 = 2,339.69');
// hand check offer 1: taxable 28x36 + 42x4 = 1,176; stipends 1,570; weekly 2,746; total 2,746x13 + 1,600 = 37,298; costs 495x13 + 450 = 6,885
ok(near(a.taxable, 1176) && near(a.stipends, 1570) && near(a.total, 37298) && near(a.costs, 6885) && near(a.stipendShare, 1570 / 2746), 'offer 1 parts');
// 2. Ranking and gap (offer 3 best on net per week despite lowest blended rate)
const res = compare([A, B, C]);
ok(res[2].rank === 1 && res[0].rank === 2 && res[1].rank === 3, 'ranks 2,3,1');
ok(near(res[2].gap, 0) && near(res[0].gap, 2339.692308 - 2172.357143), 'gaps');
// 3. Ties share a rank; an invalid offer is skipped, not ranked
const t = compare([A, {...A}, {weeks: 0, hours: 36}]);
ok(t[0].rank === 1 && t[1].rank === 1 && t[2].error && t[2].rank === undefined, 'tie + invalid');
// 4. Blank fields count as 0 (optional costs), strings accepted
const s = offer({weeks: '13', hours: '36', rate: '40', housing: '', meals: undefined});
ok(!s.error && near(s.weekly, 1440) && near(s.netPerWeek, 1440) && s.stipendShare === 0, 'blanks as zero');
// 5. Guards
ok(offer({...A, weeks: 0}).error, 'zero weeks refused'); ok(offer({...A, hours: 0}).error, 'zero hours refused');
ok(offer({...A, housing: -1}).error, 'negative refused'); ok(offer({...A, rate: 'x'}).error, 'non-number refused');
// 6. A net loss is shown, not hidden
const loss = offer({weeks: 4, hours: 36, rate: 10, myHousing: 1000});
ok(!loss.error && loss.net < 0 && loss.netPerWeek < 0, 'negative net allowed');
// 7. Properties: identities hold for random offers
for (let i = 0; i < 2000; i++) {
  const p = {}; for (const k of Object.keys(A)) p[k] = Math.random() * (k === 'weeks' ? 26 : k === 'hours' ? 60 : 1500);
  p.weeks += 1; p.hours += 1;
  const q = offer(p);
  ok(near(q.weekly, q.taxable + q.stipends, 1e-6) && near(q.blended * q.paidHours, q.weekly, 1e-6) && near(q.netPerWeek * q.weeksCounted, q.total - q.costs, 1e-6)
    && q.stipendShare >= 0 && q.stipendShare <= 1, 'property');
}
console.log(fail ? `${fail} failures of ${n}` : `all travel nurse tests passed (${n} checks)`); process.exit(fail ? 1 : 0);
