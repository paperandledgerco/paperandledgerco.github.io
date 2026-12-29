// Outbound Gumroad link tagging (2026-12-13). The static href keeps utm_source=site + medium + campaign, so links
// work and stay attributed without JS. With JS, utm_content becomes the visitor's referrer class and any button id
// that was in utm_content moves to utm_term, so Gumroad Analytics can split site sales by google/bing/pinterest/...
const KEY = 'pl_ref';
const CLASSES = ['google', 'bing', 'duckduckgo', 'pinterest', 'youtube', 'tiktok', 'instagram', 'facebook', 'direct', 'other'];

export function classify(referrer, search, ownHost) {
  // 1) an explicit utm_source on the landing URL wins (our pins/videos link with utm_source=pinterest|youtube)
  const src = (new URLSearchParams(search || '').get('utm_source') || '').toLowerCase();
  if (CLASSES.includes(src) && src !== 'direct' && src !== 'other') return src;
  if (!referrer) return 'direct';
  let h;
  try { h = new URL(referrer).hostname.toLowerCase(); } catch (e) { return 'other'; }
  if (ownHost && h === ownHost.toLowerCase()) return null; // internal navigation: keep the stored class
  const is = (d) => h === d || h.endsWith('.' + d);
  const tld = (name) => new RegExp('(^|\\.)' + name + '\\.((com|co)(\\.[a-z]{2})?|[a-z]{2})$').test(h);
  if (tld('google') || h === 'com.google.android.googlequicksearchbox') return 'google';
  if (is('bing.com')) return 'bing';
  if (is('duckduckgo.com')) return 'duckduckgo';
  if (tld('pinterest') || is('pin.it')) return 'pinterest';
  if (is('youtube.com') || is('youtu.be')) return 'youtube';
  if (is('tiktok.com')) return 'tiktok';
  if (is('instagram.com')) return 'instagram';
  if (is('facebook.com') || is('fb.com')) return 'facebook';
  return 'other';
}

export function tagUrl(href, cls) {
  let u;
  try { u = new URL(href); } catch (e) { return href; }
  if (!/(^|\.)gumroad\.com$/.test(u.hostname)) return href;
  const p = u.searchParams;
  if (p.get('utm_source') !== 'site') return href; // only our own site links
  const old = p.get('utm_content');
  if (old && !CLASSES.includes(old) && !p.get('utm_term')) p.set('utm_term', old);
  p.set('utm_content', cls);
  return u.toString();
}

export function apply(doc, store) {
  const loc = doc.location;
  let cls = classify(doc.referrer, loc.search, loc.hostname);
  try {
    if (cls) store.setItem(KEY, cls); else cls = store.getItem(KEY) || 'direct';
  } catch (e) { cls = cls || 'direct'; }
  doc.querySelectorAll('a[href*="gumroad.com"]').forEach((a) => { a.href = tagUrl(a.href, cls); });
  return cls;
}

if (typeof document !== 'undefined') {
  let s; try { s = window.sessionStorage; } catch (e) { s = {getItem() { return null; }, setItem() {}}; }
  apply(document, s);
}
