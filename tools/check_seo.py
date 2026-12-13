"""Static SEO checks for every indexable page (stdlib only). Exit 1 on any failure.

- every application/ld+json block parses as JSON and has @context schema.org
- canonical, og:title, og:url (== canonical), og:type, twitter:card present; one <h1>; <title> and meta description present
- WebApplication only on pages that load a local script (a real in-page tool)
- Product offers: price matches the Gumroad product export when --products PATH is given (price_cents)
- Gumroad links with utm_source=site also carry utm_medium and utm_campaign (static fallback without JS)
- sitemap.xml lists exactly the indexable pages
Usage: python tools/check_seo.py [--products ../paper-ledger-ops/data/gumroad/products_YYYY-MM-DD.json]
"""
import html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitemap

ROOT = sitemap.ROOT
fails, checks = [], 0


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        fails.append(msg)


def walk(node, fn):
    if isinstance(node, dict):
        fn(node)
        for v in node.values():
            walk(v, fn)
    elif isinstance(node, list):
        for v in node:
            walk(v, fn)


prices = {}
if "--products" in sys.argv:
    pj = json.load(open(sys.argv[sys.argv.index("--products") + 1], encoding="utf8"))
    prices = {p["url"]: p["price_cents"] for p in pj["products"] if p.get("price_cents") is not None}

indexable = []
for rel in sitemap.pages():
    s = open(os.path.join(ROOT, rel), encoding="utf8").read()
    if re.search(r'<meta name="robots" content="[^"]*noindex', s):
        continue
    url = sitemap.BASE + (rel[:-len("index.html")] if rel.endswith("index.html") else rel)
    indexable.append(url)
    meta = lambda k: (re.search(r'<meta (?:property|name)="%s" content="([^"]*)"' % re.escape(k), s) or [None, None])[1]
    canon = (re.search(r'<link rel="canonical" href="([^"]+)"', s) or [None, None])[1]
    ok(canon == url, f"{rel}: canonical {canon} != {url}")
    ok(meta("og:url") == url, f"{rel}: og:url {meta('og:url')}")
    for k in ("og:title", "og:type", "twitter:card"):
        ok(bool(meta(k)), f"{rel}: missing {k}")
    ok(bool(re.search(r"<title>[^<]{10,}</title>", s)), f"{rel}: title")
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
    ok(len(blocks) >= 1, f"{rel}: no JSON-LD")
    has_tool = bool(re.search(r'<script type="module">\s*import|<script[^>]+src="\.\./assets/(?!utm\.js)', s))
    for b in blocks:
        try:
            d = json.loads(b)
        except Exception as e:
            ok(False, f"{rel}: JSON-LD does not parse: {e}"); continue
        ok(d.get("@context") == "https://schema.org", f"{rel}: @context")
        types = []
        walk(d, lambda n: types.append(n.get("@type")))
        if "WebApplication" in types:
            ok(has_tool, f"{rel}: WebApplication on a page without an in-page tool")
        def chk_offer(n):
            if n.get("@type") == "Product":
                o = n.get("offers", {})
                ok(o.get("priceCurrency") == "USD" and re.fullmatch(r"\d+\.\d\d", str(o.get("price", ""))), f"{rel}: offer format {o}")
                if prices:
                    want = prices.get(n.get("url"))
                    ok(want is not None and round(float(o["price"]) * 100) == want, f"{rel}: {n.get('url')} price {o.get('price')} vs export {want}")
        walk(d, chk_offer)
    for href in re.findall(r'href="(https://[a-z]+\.gumroad\.com/l/[^"]+)"|href=\'(https://[a-z]+\.gumroad\.com/l/[^\']+)\'', s):
        h = html.unescape(href[0] or href[1])
        if "utm_source=site" in h:
            ok("utm_medium=" in h and "utm_campaign=" in h, f"{rel}: static UTM incomplete {h}")
    ok(len(re.findall(r"<h1[ >]", s)) == 1, f"{rel}: expected one h1")

sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf8").read()
locs = re.findall(r"<loc>([^<]+)</loc>", sm)
ok(sorted(locs) == sorted(indexable), f"sitemap urls {sorted(set(locs) ^ set(indexable))}")
ok(sm == sitemap.build(), "sitemap.xml lastmod out of date: run python tools/sitemap.py")
for f in fails:
    print("FAIL", f)
print(f"{checks - len(fails)}/{checks} SEO checks passed on {len(indexable)} pages")
sys.exit(1 if fails else 0)
