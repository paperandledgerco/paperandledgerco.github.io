// Commercial cleaning bid from production rates (Paper & Ledger Co). Pure function, tested by test_bid.mjs.
// Same method as the Commercial Cleaning Bid Calculator workbook: hours per visit = sq ft / production rate (sq ft per
// labor-hour) and each area has its own visits per week; monthly hours = sum(hours per visit x visits) x 52/12 + periodic hours per year / 12; direct cost =
// hours x wage x (1 + burden) + hours x supplies + round-trip travel every service night; overhead = % of direct cost;
// bid = total cost / (1 - margin), rounded UP to the step and never below the minimum monthly bid.
export function bid({areas, visitsPerWeek, periodicHoursPerYear = 0, wage, burdenPct = 0, suppliesPerHour = 0,
  milesOneWay = 0, costPerMile = 0, overheadPct = 0, marginPct, roundTo = 0, minBid = 0, clientBudget = 0}) {
  const n = (x) => Number(x === '' || x === undefined || x === null ? 0 : x);
  const V = n(visitsPerWeek), PH = n(periodicHoursPerYear), W = n(wage), B = n(burdenPct) / 100, S = n(suppliesPerHour);
  const MI = n(milesOneWay), CM = n(costPerMile), O = n(overheadPct) / 100, M = n(marginPct) / 100, R = n(roundTo);
  const MB = n(minBid), CB = n(clientBudget);
  if (![V, PH, W, B, S, MI, CM, O, M, R, MB, CB].every(Number.isFinite)) return {error: 'Enter numbers in every box.'};
  if ([V, PH, W, B, S, MI, CM, O, R, MB, CB].some((x) => x < 0)) return {error: 'Amounts cannot be negative.'};
  if (!(V >= 1 && V <= 7)) return {error: 'Visits per week must be between 1 and 7.'};
  if (!(M >= 0 && M < 1)) return {error: 'Target margin must be at least 0% and under 100%.'};
  if (W <= 0) return {error: 'Enter the hourly wage you pay.'};
  let sqft = 0, weeklyHours = 0;
  for (const a of areas || []) {
    const f = n(a.sqft), r = n(a.rate), v = (a.visits === '' || a.visits === undefined || a.visits === null) ? V : Number(a.visits);
    if (![f, r, v].every(Number.isFinite)) return {error: 'Enter numbers in every box.'};
    if (f < 0 || r < 0 || v < 0) return {error: 'Amounts cannot be negative.'};
    if (f === 0) continue;
    if (r <= 0) return {error: 'Each area with square feet needs a production rate above 0.'};
    if (v > 7) return {error: 'An area cannot be cleaned more than 7 times a week.'};
    sqft += f; weeklyHours += f / r * v;
  }
  if (weeklyHours === 0 && PH === 0) return {error: 'Add at least one area (square feet, production rate, visits).'};
  const perMonth = 52 / 12;
  const hours = weeklyHours * perMonth + PH / 12;
  const labor = hours * W * (1 + B), supplies = hours * S, travel = MI * 2 * V * perMonth * CM;
  const direct = labor + supplies + travel, overhead = direct * O, cost = direct + overhead;
  const raw = cost / (1 - M);
  const cents = Math.round(raw * 100) / 100;
  const rounded = R > 0 ? Math.ceil(cents / R - 1e-9) * R : raw;
  const price = Math.max(MB, rounded);
  const profit = price - cost;
  return {sqft, weeklyHours, hoursPerNight: weeklyHours / V, hours, labor, supplies, travel, direct, overhead, cost, raw, price, profit,
    realMargin: price > 0 ? profit / price : 0, perLaborHour: hours > 0 ? price / hours : null,
    perSqft: sqft > 0 ? price / sqft : null, annual: price * 12, minApplied: MB > rounded,
    budgetMargin: CB > 0 ? (CB - cost) / CB : null, budgetGap: CB > 0 ? CB - price : null};
}
