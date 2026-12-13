"""Submit changed site URLs to IndexNow (Bing, Yandex, Seznam, Naver...; Google does not use IndexNow). Stdlib only.

Usage:
  python tools/indexnow.py --all                 # every URL in sitemap.xml
  python tools/indexnow.py --since <git-rev>     # pages whose file (or a file it loads) changed since <rev>
  python tools/indexnow.py URL [URL ...]
  add --dry-run to print without sending; --log PATH to change the log (default ../paper-ledger-ops/data/indexnow.jsonl)
The key is the <32 hex>.txt file in the site root (already live). The script first checks the live key file answers
with the key, then POSTs {host, key, keyLocation, urlList} and appends {at, urls, status, ...} to the log.
HTTP 200/202 = received (not a promise to index). 403 = key not valid, 422 = URLs not on host, 429 = too many requests.
"""
import datetime, json, os, re, subprocess, sys, urllib.error, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitemap

HOST = "paperandledgerco.github.io"
ENDPOINT = "https://api.indexnow.org/indexnow"
DEFAULT_LOG = os.path.join(os.path.dirname(sitemap.ROOT), "paper-ledger-ops", "data", "indexnow.jsonl")
UA = "paperandledgerco-indexnow/1.0"


def key():
    ks = [f[:-4] for f in os.listdir(sitemap.ROOT) if re.fullmatch(r"[0-9a-f]{8,128}\.txt", f)
          and open(os.path.join(sitemap.ROOT, f)).read().strip() == f[:-4]]
    if len(ks) != 1:
        raise SystemExit(f"expected exactly one IndexNow key file in the site root, found {ks}")
    return ks[0]


def sitemap_urls():
    return re.findall(r"<loc>([^<]+)</loc>", open(os.path.join(sitemap.ROOT, "sitemap.xml"), encoding="utf8").read())


def changed_since(rev):
    files = set(sitemap.git("diff", "--name-only", rev, "HEAD").split())
    urls = []
    for rel in sitemap.pages():
        url = sitemap.BASE + (rel[:-len("index.html")] if rel.endswith("index.html") else rel)
        if url in sitemap_urls() and sitemap.deps(rel) & files:
            urls.append(url)
    return urls


def http(req, timeout=30):
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode("utf8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf8", "replace")


def main(argv):
    dry = "--dry-run" in argv
    log = argv[argv.index("--log") + 1] if "--log" in argv else DEFAULT_LOG
    if "--all" in argv:
        urls = sitemap_urls()
    elif "--since" in argv:
        urls = changed_since(argv[argv.index("--since") + 1])
    else:
        urls = [a for a in argv if a.startswith("https://")]
    urls = list(dict.fromkeys(urls))
    bad = [u for u in urls if not u.startswith(f"https://{HOST}/")]
    if bad:
        raise SystemExit(f"not on {HOST}: {bad}")
    if not urls:
        print("nothing to submit"); return 0
    k = key()
    loc = f"https://{HOST}/{k}.txt"
    body = {"host": HOST, "key": k, "keyLocation": loc, "urlList": urls}
    if dry:
        print(json.dumps(body, indent=1)); return 0
    st, txt = http(urllib.request.Request(loc, headers={"User-Agent": UA}))
    if st != 200 or txt.strip() != k:
        raise SystemExit(f"live key file check failed: {loc} -> {st} {txt[:80]!r}")
    req = urllib.request.Request(ENDPOINT, data=json.dumps(body).encode("utf8"), method="POST",
                                 headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": UA})
    st, txt = http(req)
    rec = {"at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "urls": urls, "status": st,
           "endpoint": ENDPOINT, "response": txt[:300], "site_commit": sitemap.git("rev-parse", "--short", "HEAD").strip()}
    os.makedirs(os.path.dirname(log), exist_ok=True)
    with open(log, "a", encoding="utf8", newline="\n") as f:
        f.write(json.dumps(rec) + "\n")
    print(json.dumps(rec))
    return 0 if st in (200, 202) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
