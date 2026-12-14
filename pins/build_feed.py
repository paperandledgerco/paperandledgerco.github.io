"""Pinterest RSS auto-publish feeds for paperandledgerco.github.io (runs in this repo's own GitHub Action, hourly).

pins/queue.json: [{"id", "image": "queue/<id>.jpg", "title", "description", "link", "board", "release_at": ISO-UTC}]
Writes pins/feed-<board-slug>.xml with every item whose release_at has passed (newest 60), so a pre-built queue drips out
at the planned rate (12/day). Pinterest reads each feed about once a day and creates one Pin per new item on the board the
feed is connected to (Pinterest: up to 200 Pins/day; feed must be on the claimed site). Stdlib only.
"""
import datetime as dt, json, re
from email.utils import format_datetime
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
SITE = 'https://paperandledgerco.github.io'
now = dt.datetime.now(dt.timezone.utc)


def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


q = json.loads((HERE / 'queue.json').read_text(encoding='utf-8')) if (HERE / 'queue.json').exists() else []
boards = {}
for it in q:
    if dt.datetime.fromisoformat(it['release_at'].replace('Z', '+00:00')) <= now and (HERE / it['image']).exists():
        boards.setdefault(it['board'], []).append(it)
index = []
for board, items in boards.items():
    items = sorted(items, key=lambda i: i['release_at'], reverse=True)[:60]
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>',
           f'<title>Paper &amp; Ledger Co. - {escape(board)}</title><link>{SITE}/</link>',
           f'<description>{escape(board)} pins from Paper &amp; Ledger Co.</description>']
    for i in items:
        img = f"{SITE}/pins/{i['image']}"
        when = format_datetime(dt.datetime.fromisoformat(i['release_at'].replace('Z', '+00:00')))
        out.append(f"<item><title>{escape(i['title'])}</title><link>{escape(i['link'])}</link>"
                   f"<description>{escape(i['description'])}</description><guid isPermaLink=\"false\">{escape(i['id'])}</guid>"
                   f"<pubDate>{when}</pubDate><enclosure url=\"{img}\" type=\"image/jpeg\" length=\"0\"/>"
                   f"<media:content url=\"{img}\" medium=\"image\" type=\"image/jpeg\"/></item>")
    out.append('</channel></rss>')
    name = f'feed-{slug(board)}.xml'
    (HERE / name).write_text('\n'.join(out) + '\n', encoding='utf-8')
    index.append({'board': board, 'feed': f'{SITE}/pins/{name}', 'released': len(items)})
(HERE / 'feeds.json').write_text(json.dumps({'built_at': now.isoformat(timespec='seconds'), 'feeds': index,
                                             'queued_future': sum(1 for i in q if dt.datetime.fromisoformat(i['release_at'].replace('Z', '+00:00')) > now)}, indent=1) + '\n', encoding='utf-8')
print(json.dumps(index))
