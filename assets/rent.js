// Rent due vs collected, year to date (Paper & Ledger Co). Pure function, tested by test_rent.mjs.
// Same rule as the Landlord Rent Ledger workbook: a full month of rent is due for every month the unit is occupied
// at any time (no proration). Months are 1-12 of one calendar year; "asOf" is the last month counted.
export function rentRoll({asOf, units}) {
  const M = Number(asOf);
  if (!Number.isInteger(M) || M < 1 || M > 12) return {error: 'Choose the month to count up to (1-12).'};
  if (!Array.isArray(units) || units.length === 0) return {error: 'Add at least one unit.'};
  const rows = [];
  for (const [i, u] of units.entries()) {
    const name = String(u.name ?? '').trim() || `Unit ${i + 1}`;
    const blank = [u.rent, u.collected].every((v) => v === '' || v === undefined || v === null);
    if (blank) continue;                                        // an empty row is skipped, not an error
    const rent = Number(u.rent), got = Number(u.collected === '' ? 0 : u.collected);
    const from = Number(u.from ?? 1), to = u.to === '' || u.to === undefined || u.to === null ? 12 : Number(u.to);
    if (![rent, got].every(Number.isFinite)) return {error: `${name}: enter numbers for rent and collected.`};
    if (rent < 0 || got < 0) return {error: `${name}: amounts cannot be negative.`};
    if (![from, to].every(Number.isInteger) || from < 1 || from > 12 || to < 1 || to > 12) return {error: `${name}: months must be 1-12.`};
    if (to < from) return {error: `${name}: the move-out month is before the move-in month.`};
    const months = Math.max(0, Math.min(to, M) - from + 1);     // occupied months up to the as-of month
    const due = rent * months, potential = rent * M;            // potential = rent if the unit had been let every month
    rows.push({name, rent, months, due, collected: got, balance: got - due, vacancyLoss: potential - due, potential});
  }
  if (rows.length === 0) return {error: 'Enter the monthly rent for at least one unit.'};
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  const t = {due: sum('due'), collected: sum('collected'), potential: sum('potential'), vacancyLoss: sum('vacancyLoss')};
  t.short = rows.reduce((a, r) => a + Math.max(0, -r.balance), 0);   // owed by units that are behind
  t.ahead = rows.reduce((a, r) => a + Math.max(0, r.balance), 0);    // prepaid or extra (e.g. fees) by units ahead
  t.collectionRate = t.due > 0 ? t.collected / t.due : null;          // collected / due
  t.economicOccupancy = t.potential > 0 ? t.collected / t.potential : null; // collected / full-occupancy rent
  return {rows, totals: t, behind: rows.filter((r) => r.balance < -0.005).map((r) => r.name)};
}
