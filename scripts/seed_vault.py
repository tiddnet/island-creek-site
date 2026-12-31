#!/usr/bin/env python3
"""Load each house's stored reviews into Firestore, readable only by its owner.

--apply also deletes stored reviews that are no longer in the export. Copies an
owner already published stay until the owner removes them.

  python3 scripts/seed_vault.py            # dry run
  python3 scripts/seed_vault.py --apply

private/reviews.json comes from scripts/export_reviews.py. Who owns which lot is
already in the HOA portal (members/{uid}), so there is no owner list here. Logs
in the same way as the portal's seed_roster.py: a `gcloud auth login` account
that is Owner or Editor of the Firebase project.
"""
import argparse, json, subprocess, urllib.parse, urllib.request
from pathlib import Path

PROJECT = "island-creek-hoa"
BASE = f"https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents"


def value(v):
    return {"integerValue": str(v)} if isinstance(v, int) else {"stringValue": v}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    reviews = json.loads((Path(__file__).resolve().parents[1] / "private/reviews.json").read_text())
    for lot, items in reviews.items():
        print(f"{lot}: {len(items)}")
    if not args.apply:
        print("Dry run. Add --apply to write.")
        return
    token = subprocess.run(["gcloud", "auth", "print-access-token"], check=True, capture_output=True, text=True).stdout.strip()
    auth = {"Authorization": f"Bearer {token}", "X-Goog-User-Project": PROJECT}
    for lot, items in reviews.items():
        # Drop stored reviews the export no longer has (removed or edited at the source).
        keep, page = {r["id"] for r in items}, ""
        stale = []
        while True:
            url = f"{BASE}/reviewVault/{urllib.parse.quote(lot)}/items?pageSize=300&mask.fieldPaths=date&pageToken={page}"
            with urllib.request.urlopen(urllib.request.Request(url, headers=auth), timeout=60) as resp:
                data = json.load(resp)
            stale += [d["name"].rsplit("/", 1)[1] for d in data.get("documents", []) if d["name"].rsplit("/", 1)[1] not in keep]
            page = data.get("nextPageToken", "")
            if not page:
                break
        for rid in stale:
            url = f"{BASE}/reviewVault/{urllib.parse.quote(lot)}/items/{rid}"
            with urllib.request.urlopen(urllib.request.Request(url, method="DELETE", headers=auth), timeout=60) as resp:
                resp.read()
        for r in items:
            body = {"fields": {k: value(v) for k, v in r.items() if k != "id"}}
            req = urllib.request.Request(
                f"{BASE}/reviewVault/{urllib.parse.quote(lot)}/items/{r['id']}", data=json.dumps(body).encode(), method="PATCH",
                headers={"Content-Type": "application/json", **auth})
            with urllib.request.urlopen(req, timeout=60) as resp:
                resp.read()
    print("Written.")


if __name__ == "__main__":
    main()
