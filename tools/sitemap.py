"""Regenerate sitemap.xml with real lastmod dates (stdlib only).

lastmod of a page = newest git commit date (committer date, YYYY-MM-DD) of the page file and the local files it loads
(stylesheets, scripts, ES-module imports, downloadable PDFs it links). A file with uncommitted changes counts as today.
Pages with <meta name="robots" content="noindex..."> are left out.
Usage: python tools/sitemap.py [--check]   (--check exits 1 if sitemap.xml is out of date)
"""
import datetime, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://paperandledgerco.github.io/"


def git(*a):
    return subprocess.run(["git", "-C", ROOT, *a], capture_output=True, text=True, check=True).stdout


def pages():
    out = []
    for dp, dn, fn in os.walk(ROOT):
        dn[:] = [d for d in dn if not d.startswith(".") and d not in ("tools", "p", "assets")]
        for f in fn:
            if f.endswith(".html") and not f.startswith("google"):
                out.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, "/"))
    return sorted(out)


def deps(rel, seen=None):
    seen = seen if seen is not None else set()
    if rel in seen or not os.path.isfile(os.path.join(ROOT, rel)):
        return seen
    seen.add(rel)
    text = open(os.path.join(ROOT, rel), encoding="utf8", errors="replace").read()
    base = os.path.dirname(rel)
    refs = re.findall(r'(?:src|href)=["\']([^"\'#?]+\.(?:css|js|mjs|pdf))["\']', text) + re.findall(r'from\s+["\']([^"\']+\.js)["\']', text)
    for r in refs:
        if "://" in r:
            continue
        deps(os.path.normpath(os.path.join(base, r)).replace(os.sep, "/"), seen)
    return seen


def lastmod(files):
    dirty = set(l[3:].strip().strip('"') for l in git("status", "--porcelain", "--untracked-files=all").splitlines())
    today = datetime.date.today().isoformat()
    best = ""
    for f in files:
        d = today if f in dirty else git("log", "-1", "--format=%cs", "--", f).strip()
        best = max(best, d or today)
    return best


def build():
    rows = []
    for rel in pages():
        text = open(os.path.join(ROOT, rel), encoding="utf8", errors="replace").read()
        if re.search(r'<meta name="robots" content="[^"]*noindex', text):
            continue
        url = BASE + (rel[:-len("index.html")] if rel.endswith("index.html") else rel)
        rows.append((0 if url == BASE else 1, url, lastmod(deps(rel))))
    rows.sort()
    body = "".join(f"<url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n" for _, u, d in rows)
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "</urlset>\n"


if __name__ == "__main__":
    new = build()
    path = os.path.join(ROOT, "sitemap.xml")
    old = open(path, encoding="utf8").read() if os.path.exists(path) else ""
    if "--check" in sys.argv:
        print("sitemap up to date" if old == new else "sitemap OUT OF DATE")
        sys.exit(0 if old == new else 1)
    open(path, "w", encoding="utf8", newline="\n").write(new)
    print(new)
