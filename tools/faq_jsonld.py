"""Build FAQPage JSON-LD from the visible <details><summary>Q</summary><p>A</p></details> blocks of a page (stdlib only).

The page marks the spot with <!--FAQ-JSONLD--> (first run) or an earlier generated block between <!--FAQ-JSONLD--> and
<!--/FAQ-JSONLD--> (re-run). Keeps structured data identical to the visible text. Idempotent.
Usage: python tools/faq_jsonld.py PAGE.html [PAGE.html ...]   (--check: exit 1 if any page would change)
"""
import html, json, re, sys


def strip(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def build(text):
    qa = re.findall(r"<details><summary>(.*?)</summary>(.*?)</details>", text, re.S)
    if not qa:
        raise SystemExit("no <details> FAQ blocks found")
    data = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in qa]}
    block = '<!--FAQ-JSONLD-->\n<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False) + "\n</script><!--/FAQ-JSONLD-->"
    new, k = re.subn(r"<!--FAQ-JSONLD-->(?:.*?<!--/FAQ-JSONLD-->)?", lambda m: block, text, count=1, flags=re.S)
    if not k:
        raise SystemExit("no <!--FAQ-JSONLD--> marker")
    return new, len(qa)


if __name__ == "__main__":
    check = "--check" in sys.argv
    changed = 0
    for p in [a for a in sys.argv[1:] if not a.startswith("--")]:
        old = open(p, encoding="utf8").read()
        new, nq = build(old)
        if new != old:
            changed += 1
            if not check:
                open(p, "w", encoding="utf8", newline="\n").write(new)
        print(f"{p}: {nq} questions{' (would change)' if check and new != old else ''}")
    sys.exit(1 if check and changed else 0)
