import {classify, tagUrl} from './utm.js';
let n = 0, bad = 0;
const eq = (got, want, msg) => { n++; if (got !== want) { bad++; console.log('FAIL', msg, '\n  got ', got, '\n  want', want); } };
const H = 'paperandledgerco.github.io';
const cases = [
  ['https://www.tiktok.com/', '', 'tiktok'], ['https://l.instagram.com/', '', 'instagram'], ['https://m.facebook.com/', '', 'facebook'], ['', '?utm_source=tiktok', 'tiktok'], ['https://tiktok.com.evil.io/', '', 'other'],
  ['https://www.google.com/', '', 'google'], ['https://www.google.co.uk/', '', 'google'], ['android-app://com.google.android.googlequicksearchbox/', '', 'google'], ['https://www.google.com.au/', '', 'google'], ['https://google.de/', '', 'google'], ['https://pinterest.evil.io/', '', 'other'],
  ['https://www.bing.com/search?q=x', '', 'bing'], ['https://cn.bing.com/', '', 'bing'], ['https://duckduckgo.com/', '', 'duckduckgo'],
  ['https://www.pinterest.com/pin/1/', '', 'pinterest'], ['https://pinterest.co.uk/', '', 'pinterest'], ['https://pin.it/abc', '', 'pinterest'],
  ['https://www.youtube.com/', '', 'youtube'], ['https://m.youtube.com/', '', 'youtube'], ['https://youtu.be/x', '', 'youtube'],
  ['', '', 'direct'], ['https://news.ycombinator.com/', '', 'other'], ['https://notgoogle.com/', '', 'other'], ['https://google.evil.io/', '', 'other'],
  ['https://bing.com.evil.io/', '', 'other'], ['not a url', '', 'other'],
  ['', '?utm_source=pinterest&utm_medium=pin', 'pinterest'], ['https://www.google.com/', '?utm_source=youtube', 'youtube'],
  ['', '?utm_source=newsletter', 'direct'], ['https://' + H + '/cleaning/', '', null],
];
for (const [r, s, want] of cases) eq(classify(r, s, H), want, `classify(${r}, ${s})`);
const g = 'https://paperandledgerco.gumroad.com/l/caregiver-binder-large-print?utm_source=site&utm_medium=site_caregiver&utm_campaign=caregiver_largeprint';
eq(tagUrl(g, 'google'), g + '&utm_content=google', 'adds utm_content, keeps source/medium/campaign');
const g2 = 'https://paperandledgerco.gumroad.com/l/x?utm_source=site&utm_medium=site_cleaning&utm_campaign=margin_calc&utm_content=free';
eq(tagUrl(g2, 'bing'), 'https://paperandledgerco.gumroad.com/l/x?utm_source=site&utm_medium=site_cleaning&utm_campaign=margin_calc&utm_content=bing&utm_term=free', 'moves button id to utm_term');
eq(tagUrl(tagUrl(g2, 'bing'), 'google'), 'https://paperandledgerco.gumroad.com/l/x?utm_source=site&utm_medium=site_cleaning&utm_campaign=margin_calc&utm_content=google&utm_term=free', 'idempotent re-tag');
eq(tagUrl('https://paperandledgerco.gumroad.com', 'google'), 'https://paperandledgerco.gumroad.com', 'store link without utm untouched');
eq(tagUrl('https://example.com/?utm_source=site', 'google'), 'https://example.com/?utm_source=site', 'non-gumroad untouched');
eq(tagUrl('https://gumroad.com.evil.io/l/x?utm_source=site', 'google'), 'https://gumroad.com.evil.io/l/x?utm_source=site', 'lookalike host untouched');
eq(tagUrl('https://paperandledgerco.gumroad.com/l/x?utm_source=youtube', 'google'), 'https://paperandledgerco.gumroad.com/l/x?utm_source=youtube', 'other source untouched');
console.log(`${n - bad}/${n} utm tests passed`);
process.exit(bad ? 1 : 0);
