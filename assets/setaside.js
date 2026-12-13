// Tax set-aside check for booth renters and other self-employed people (Paper & Ledger Co). Pure function, tested by
// test_setaside.mjs. It applies a rate the user CHOOSES to their profit; it does not calculate tax owed.
export function setAside({income, expenses = 0, ratePct, setAsideSoFar = 0, weeksLeft = 0}) {
  const n = Number;
  const I = n(income), E = n(expenses), r = n(ratePct) / 100, P = n(setAsideSoFar), W = n(weeksLeft);
  if (![I, E, r, P, W].every(Number.isFinite)) return {error: 'Enter numbers in every box.'};
  if (I < 0 || E < 0 || P < 0 || W < 0) return {error: 'Amounts cannot be negative.'};
  if (r <= 0 || r > 1) return {error: 'Set-aside rate must be above 0% and at most 100%.'};
  const profit = I - E;
  const target = Math.max(0, profit) * r;           // nothing to set aside on a loss
  const gap = target - P;                            // > 0: still exposed; < 0: ahead
  const still = Math.max(0, gap), ahead = Math.max(0, -gap);
  const perWeek = still > 0 && W >= 1 ? still / Math.floor(W) : null;
  return {profit, target, still, ahead, perWeek, covered: target > 0 ? Math.min(1, P / target) : 1};
}
