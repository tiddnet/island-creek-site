#!/usr/bin/env python3
"""Build site/data/houses.json from the obx.deals search API.

  OBX_API_KEY=... python3 scripts/sync_listings.py
  python3 scripts/sync_listings.py --api http://127.0.0.1:8765   # local API copy

The hosted API answers 401 to non-browser callers without a key (rental-intel
ADR 0442). Reviews are not copied here: only the ones an owner publishes show on
the site. Standard library only.
"""
import argparse, datetime as dt, json, os, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
YEAR = 2027
PM = {"surf_or_sound": "Surf or Sound", "hatteras_realty": "Hatteras Realty",
      "resort_realty": "Resort Realty", "seaside": "Seaside Vacations"}


def saturdays(year):
    d = dt.date(year, 1, 1)
    d += dt.timedelta(days=(5 - d.weekday()) % 7)
    while d.year == year:
        yield d
        d += dt.timedelta(days=7)


def get(api, params, key):
    req = urllib.request.Request(f"{api}/search?{urllib.parse.urlencode(params)}",
                                 headers={"User-Agent": "island-creek-site-sync"})
    if key:
        req.add_header("X-API-Key", key)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def fetch_listing(api, pid, key, pause):
    info, weeks = {}, []
    for sat in saturdays(YEAR):
        data = get(api, {"property_id": pid, "checkin": sat.isoformat()}, key)
        rows = [r for r in data["results"] if not r.get("date_offset")]
        if rows:
            r = rows[0]
            if r.get("url"):
                info = r
            if r.get("week_of"):
                allin = r.get("allin_rate")
                weeks.append({"week": sat.isoformat(), "open": bool(r.get("available")),
                              "rate": round(allin or r.get("weekly_rate") or 0) or None,
                              "allIn": bool(allin)})
        time.sleep(pause)
    return info, weeks


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--api", default="https://search-api.obx.deals")
    ap.add_argument("--pause", type=float, default=0.2)
    args = ap.parse_args()
    key = os.environ.get("OBX_API_KEY", "")

    houses = []
    for lot in json.loads((ROOT / "scripts/lots.json").read_text()):
        h = dict(lot, listing=None, weeks=[])
        pid = lot["listingId"]
        if pid:
            r, h["weeks"] = fetch_listing(args.api, pid, key, args.pause)
            if r:
                h["listing"] = {
                    "title": re.sub(r"^(AVIC\d+|\d{4} -)\s*|\s*-?\s*#\d+(-I)?$", "", r["property_name"]).strip(),
                    "manager": PM.get(r["pmc"], r["pmc"]), "url": r["url"], "image": r.get("image_url"),
                    "beds": r.get("bedrooms"), "baths": r.get("bathrooms"), "sleeps": r.get("max_occupancy"),
                    "pool": bool(r.get("has_pool")), "hotTub": bool(r.get("has_hot_tub")),
                    "pets": bool(r.get("pet_friendly")), "feetToSound": r.get("gis_ft_to_sound"),
                }
        print(f"lot {lot['lot']:>2} {lot['name']:<18} weeks={len(h['weeks'])} "
              f"open={sum(w['open'] for w in h['weeks'])}", file=sys.stderr)
        h.pop("listingId"); h.pop("canonicalId")
        houses.append(h)

    # A sync that found no listings must not overwrite a good snapshot.
    if sum(1 for h in houses if h["listing"]) < 10:
        sys.exit("fewer than 10 listings returned; keeping the previous snapshot")
    out = {"synced": dt.date.today().isoformat(), "year": YEAR, "houses": houses}
    (ROOT / "site/data/houses.json").write_text(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
