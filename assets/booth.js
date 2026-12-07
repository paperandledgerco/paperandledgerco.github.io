// Booth rent vs commission (Paper & Ledger Co). Pure function, tested by test_booth.mjs. Pre-tax, per week.
// Tips are excluded: a stylist keeps them either way, so they do not change the comparison.
export function compare({services, commissionPct, rent, costs = 0, salonCostsPct = 0}) {
  const n = Number;
  const S = n(services), c = n(commissionPct) / 100, R = n(rent), K = n(costs), sc = n(salonCostsPct) / 100;
  if (![S, c, R, K, sc].every(Number.isFinite)) return {error: 'Enter numbers in every box.'};
  if (S < 0 || R < 0 || K < 0) return {error: 'Amounts cannot be negative.'};
  if (c <= 0 || c > 1) return {error: 'Commission must be above 0% and at most 100%.'};
  if (sc < 0 || sc >= 1) return {error: 'Product/backbar charge must be at least 0% and below 100%.'};
  const commissionPay = S * c * (1 - sc);     // what the salon pays you on commission (after any product charge)
  const boothKeep = S - R - K;                 // as a renter you keep services minus rent and your own costs
  const diff = boothKeep - commissionPay;      // > 0: booth rent pays more
  const breakEven = (R + K) / (1 - c * (1 - sc)); // services per week where both are equal
  return {commissionPay, boothKeep, diff, breakEven: c * (1 - sc) >= 1 ? Infinity : breakEven,
    rentPct: S > 0 ? R / S : null, better: Math.abs(diff) < 0.005 ? 'same' : diff > 0 ? 'booth' : 'commission'};
}
