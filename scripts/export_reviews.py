#!/usr/bin/env python3
"""Export each house's stored obx.deals reviews to private/reviews.json.

Read-only. Run with rental-intel's venv from its checkout (the DB is
zstd-compressed and needs that project's opener):

  cd ~/prod/rental-intel && .venv/bin/python ~/git/island-creek-site/scripts/export_reviews.py

The output holds guest names and unpublished review text: never commit it.
"""
import hashlib, json, sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))
from analysis.db import open_sqlite  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {"hatteras_realty": "Hatteras Realty", "surf_or_sound": "Surf or Sound",
           "seaside": "Seaside Vacations", "resort_realty": "Resort Realty"}
conn = open_sqlite("file:data/rental_intel.db?mode=ro", uri=True, wait_s=30)
out = {}
for lot in json.loads((ROOT / "scripts/lots.json").read_text()):
    if not lot["canonicalId"]:
        continue
    rows = conn.execute(
        "SELECT source, reviewer_name, rating, review_date, review_text FROM property_review_items "
        "WHERE canonical_id = ? ORDER BY review_date DESC, review_id", (lot["canonicalId"],)).fetchall()
    items = []
    for source, who, rating, date, text in rows:
        if not (text or rating):
            continue
        key = hashlib.sha256(f"{source}|{who}|{date}|{text}".encode()).hexdigest()[:20]
        items.append({"id": key, "who": who or "Guest", "rating": rating or 0, "date": (date or "")[:7],
                      "text": text or "", "source": SOURCES.get(source, source)})
    out[lot["address"]] = items
conn.close()
(ROOT / "private").mkdir(exist_ok=True)
(ROOT / "private/reviews.json").write_text(json.dumps(out, indent=1))
print({k: len(v) for k, v in out.items()})
