// Raise and counter-offer maths (Paper & Ledger Co). Pure functions, tested by test_raise.mjs.
// counter() uses the same formulas as the Salary Negotiation & Raise Request Kit's Counter-offer sheet.
const blank = (x) => x === '' || x === undefined || x === null;
const num = (x) => Number(blank(x) ? 0 : x);

// Raise: current pay (per year, or per hour with hours per week), and EITHER a raise % OR a new pay figure (new pay wins).
export function raise({current, unit = 'year', hoursPerWeek = 40, raisePct = '', newPay = '', inflationPct = 0}) {
  const C = num(current), H = num(hoursPerWeek), I = num(inflationPct) / 100, P = num(raisePct) / 100, N = num(newPay);
  if (![C, H, I, P, N].every(Number.isFinite)) return {error: 'Enter numbers in every box.'};
  if (C <= 0) return {error: 'Enter your current pay.'};
  if (H < 0 || N < 0) return {error: 'Amounts cannot be negative.'};
  if (unit === 'hour' && H <= 0) return {error: 'Enter your hours per week.'};
  if (I <= -1) return {error: 'Price change must be above -100%.'};
  if (blank(raisePct) && blank(newPay)) return {error: 'Enter a raise % or your new pay.'};
  if (P <= -1 && blank(newPay)) return {error: 'A pay cut cannot be 100% or more.'};
  const next = blank(newPay) ? C * (1 + P) : N;
  const toYear = unit === 'hour' ? H * 52 : 1;
  const oldYear = C * toYear, newYear = next * toYear, perYear = newYear - oldYear;
  const pct = (next - C) / C;
  return {newPay: next, pct, oldYear, newYear, perYear, perMonth: perYear / 12, perPaycheck: perYear / 26,
    perHour: unit === 'hour' ? next - C : (H > 0 ? perYear / (H * 52) : null),
    realPct: (1 + pct) / (1 + I) - 1, keepPace: C * (1 + I)};
}

// Counter-offer: offer, % above, rounding step, optional market high cap, assumed yearly raise, optional walk-away number.
export function counter({offer, abovePct, roundTo = 0, marketHigh = 0, yearlyRaisePct = 0, walkAway = 0}) {
  const O = num(offer), A = num(abovePct) / 100, R = num(roundTo), MH = num(marketHigh), G = num(yearlyRaisePct) / 100, WA = num(walkAway);
  if (![O, A, R, MH, G, WA].every(Number.isFinite)) return {error: 'Enter numbers in every box.'};
  if (O <= 0) return {error: 'Enter the base salary offered.'};
  if ([A, R, MH, G, WA].some((x) => x < 0)) return {error: 'Amounts cannot be negative.'};
  const raw = Math.round(O * (1 + A) * 100) / 100;
  const byPct = R > 0 ? Math.ceil(raw / R - 1e-9) * R : Math.round(raw);
  const suggested = Math.max(O, Math.min(byPct, MH > 0 ? MH : byPct)); // never below the offer, never above market high
  const extra = suggested - O;
  return {byPct, suggested, capped: MH > 0 && byPct > MH, atOrAboveHigh: MH > 0 && O >= MH, extra,
    perMonth: extra / 12, perPaycheck: extra / 26, fiveYear: G === 0 ? extra * 5 : extra * ((1 + G) ** 5 - 1) / G,
    walkAway: WA > 0 ? (O >= WA ? 'meets' : 'below') : null, overWalkAway: WA > 0 ? O - WA : null};
}
