// Smoke test for the in-page scripts of the calculator pages, without a browser: runs each page's inline module against a
// tiny fake DOM (elements by id, values parsed from the HTML and from innerHTML the script writes) and checks the
// fictional example results shown on first load. Usage: node assets/test_pages.mjs
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let fail = 0, n = 0; const ok = (c, m) => {n++; if (!c) {fail++; console.log('FAIL', m);}};

function fakeDom(html) {
  const els = {};
  const el = (id) => els[id] || (els[id] = {id, value: '', textContent: '', style: {}, className: '', _html: '',
    set innerHTML(h) { this._html = h; scan(h); }, get innerHTML() { return this._html; },
    appendChild(c) { scan(c._html || ''); }, addEventListener() {}});
  const scan = (h) => {
    for (const m of h.matchAll(/<(input|select|b|td|span|div|p|tbody)\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
      const e = el(m[2]);
      const v = m[0].match(/\bvalue="([^"]*)"/);
      if (v) e.value = v[1];
      if (m[1] === 'select') { const o = h.slice(m.index).match(/<option value="([^"]*)"/); if (o) e.value = o[1]; }
    }
  };
  scan(html);
  return {els, document: {getElementById: el, createElement: () => el('_tmp' + Math.random()), querySelector: () => ({addEventListener() {}})}};
}

async function runPage(rel) {
  const html = readFileSync(join(ROOT, rel), 'utf8');
  const code = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
  const dom = fakeDom(html);
  globalThis.document = dom.document; globalThis.window = globalThis;
  const pageDir = dirname(join(ROOT, rel));
  const fixed = code.replace(/from '([^']+)'/g, (m, p) => `from '${pathToFileURL(resolve(pageDir, p)).href}'`);
  const tmp = join(mkdtempSync(join(tmpdir(), 'plpage-')), 'page.mjs');
  writeFileSync(tmp, fixed);
  await import(pathToFileURL(tmp).href);
  return dom.els;
}

let e = await runPage('cleaning/commercial-bid-calculator/index.html');
ok(e.price.textContent === '$2,950.00', 'bid page shows $2,950.00 (got ' + e.price.textContent + ')');
ok(e.cost.textContent === '$2,357.14' && e.hrs.textContent === '87.58' && e.bm.textContent === '12.7%', 'bid page cost/hours/budget margin');
ok(e.err.textContent === '' && /250\.00 below your bid/.test(e.msg.textContent), 'bid page budget note');
e.margin.value = '100'; window.run(); ok(e.err.textContent && e.price.textContent === '–', 'bid page shows error for 100% margin');

e = await runPage('travel-nurse-pay-calculator/index.html');
ok(e.o_netPerWeek0.textContent === '$2,172.36' && e.o_netPerWeek2.textContent === '$2,339.69', 'TN net per week A and C');
ok(e.o_blended1.textContent === '$71.56' && e.o_rank2.textContent === '1' && e.o_rank1.textContent === '3', 'TN blended + ranks');
ok(/Offer C leaves the most per week\. Offer B has the highest blended rate/.test(e.msg.textContent), 'TN summary line: ' + e.msg.textContent);
for (const k of ['weeks', 'hours', 'rate', 'otHours', 'otRate', 'housing', 'meals', 'bonus', 'travelPay', 'myHousing', 'insurance', 'otherCosts', 'travelCost', 'unpaidWeeks']) e[k + '2'].value = '';
window.run(); ok(e.o_netPerWeek2.textContent === '–' && e.err.textContent === '' && e.o_rank0.textContent === '1' && e.o_rank1.textContent === '2', 'TN empty column ignored');
e.weeks0.value = '0'; window.run(); ok(/Offer A/.test(e.err.textContent), 'TN error names the offer');

e = await runPage('raise-calculator/index.html');
ok(e.np.textContent === '$72,800.00 /yr' && e.py.textContent === '$2,800.00' && e.pc.textContent === '$107.69', 'raise 4% of 70k');
ok(e.real.textContent === '0.97%' && e.kp.textContent === '$72,100.00 /yr', 'real raise + keep pace');
ok(e.sg.textContent === '$84,500' && e.ex5.textContent === '$34,509' && e.wk.textContent === 'Offer meets it', 'counter example');
e.unit.value = 'hour'; e.cur.value = '25'; e.rpct.value = ''; e.newpay.value = '26.50'; window.runRaise();
ok(e.rp.textContent === '6.00%' && e.ph.textContent === '$1.50', 'hourly raise via new pay');
e.offer.value = '95000'; window.runCounter(); ok(e.sg.textContent === '$95,000' && /at or above the market high/.test(e.cmsg.textContent), 'counter at market high');

console.log(fail ? `${fail} failures of ${n}` : `all page smoke tests passed (${n} checks)`); process.exit(fail ? 1 : 0);
