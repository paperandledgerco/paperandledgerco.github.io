// Travel nurse offer comparison (Paper & Ledger Co). Pure functions, tested by test_tn.mjs.
// Same model as the Travel Nurse Contract Comparison workbook: weekly taxable pay = rate x guaranteed hours + OT rate x OT
// hours; weekly stipends = housing + meals as the offer states them; blended rate = weekly total / paid hours; contract
// total = weekly total x weeks + bonus + travel reimbursement; your costs = weekly costs x weeks + travel cost; effective net
// per week = (contract total - your costs) / (contract weeks + unpaid weeks). Before income tax; no tax determination.
const KEYS = ['weeks', 'hours', 'rate', 'otHours', 'otRate', 'housing', 'meals', 'bonus', 'travelPay', 'myHousing',
  'insurance', 'otherCosts', 'travelCost', 'unpaidWeeks'];

export function offer(o) {
  const n = (x) => Number(x === '' || x === undefined || x === null ? 0 : x);
  const v = {};
  for (const key of KEYS) {
    v[key] = n(o[key]);
    if (!Number.isFinite(v[key])) return {error: 'Enter numbers in every box.'};
  }
  if (KEYS.some((key) => v[key] < 0)) return {error: 'Amounts cannot be negative.'};
  if (v.weeks <= 0 || v.hours <= 0) return {error: 'Add contract weeks and guaranteed hours.'};
  const taxable = v.rate * v.hours + v.otRate * v.otHours;
  const stipends = v.housing + v.meals, weekly = taxable + stipends, paidHours = v.hours + v.otHours;
  const total = weekly * v.weeks + v.bonus + v.travelPay;
  const costs = (v.myHousing + v.insurance + v.otherCosts) * v.weeks + v.travelCost;
  const net = total - costs, weeksCounted = v.weeks + v.unpaidWeeks;
  return {taxable, stipends, weekly, paidHours, blended: weekly / paidHours, stipendShare: weekly > 0 ? stipends / weekly : 0,
    total, costs, net, weeksCounted, netPerWeek: net / weeksCounted};
}

export function compare(offers) {
  const res = offers.map(offer);
  const nets = res.filter((r) => !r.error).map((r) => r.netPerWeek);
  const best = nets.length ? Math.max(...nets) : null;
  for (const r of res) {
    if (r.error) continue;
    r.rank = 1 + nets.filter((x) => x > r.netPerWeek + 1e-9).length; // ties share a rank
    r.gap = best - r.netPerWeek;
  }
  return res;
}
