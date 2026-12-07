// Cleaning job price from costs and a target margin (Paper & Ledger Co). Pure function: tested by test_margin.mjs.
export function quote({hours, wage, burdenPct = 0, supplies = 0, travel = 0, marginPct, roundTo = 0}) {
  const n = (x) => Number(x);
  const h = n(hours), w = n(wage), b = n(burdenPct) / 100, s = n(supplies), tr = n(travel), m = n(marginPct) / 100, r = n(roundTo);
  if (![h, w, b, s, tr, m, r].every(Number.isFinite)) return {error: 'Enter numbers in every box.'};
  if (h <= 0 || w < 0 || s < 0 || tr < 0 || b < 0) return {error: 'Hours must be above 0 and costs cannot be negative.'};
  if (m < 0 || m >= 1) return {error: 'Margin must be at least 0% and below 100%.'};
  const labor = h * w * (1 + b);
  const cost = labor + s + tr;
  let price = cost / (1 - m);
  if (r > 0) price = Math.ceil(price / r - 1e-9) * r;
  const markupPrice = cost * (1 + m);               // the common shortcut: add the margin % to cost
  const markupMargin = markupPrice > 0 ? (markupPrice - cost) / markupPrice : 0;
  return {labor, cost, price, profit: price - cost, realMargin: price > 0 ? (price - cost) / price : 0,
    perHour: price / h, markupPrice, markupMargin, gap: price - markupPrice};
}
