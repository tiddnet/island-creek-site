# Island Creek site

Static site (no build step) for the sixteen houses of Island Creek, Avon NC.

```
site/       the deployable website, and nothing else
scripts/    sync_listings.py, export_reviews.py, seed_vault.py, dev_server.py
private/    git-ignored: stored reviews
```

## Preview

    python3 scripts/dev_server.py     # http://127.0.0.1:4317

A local preview leaves out owner photos and reviews unless you add `?live=1`.

## Refresh listings

    OBX_API_KEY=... python3 scripts/sync_listings.py

The hosted API needs a key for scripts (rental-intel ADR 0442). The first
snapshot was built from a local copy of the same API
(`--api http://127.0.0.1:8765`). Nothing refreshes it automatically yet.
`scripts/lots.json` holds the verified lot list and each house's listing id;
change it when a house changes manager.

## Owners

The site has no login and writes nothing. Owners log in on the HOA portal, which
stays at its own address, and publish on its `my-house.html`. The portal repo's
`docs/adr/0002` and `firestore.rules` govern that.

A house page shows only the reviews its owner has published. None are copied
into this repo, so `private/` must stay out of git.

## Go live

1. In the portal repo, merge `feat/public-site-side-by-side` and publish its
   `firestore.rules` in the Firebase console (publish the current file from
   `main`, never an older copy).
2. Run `export_reviews.py`, then `seed_vault.py --apply`.
3. Create `tiddnet/island-creek-site`, push, and set Settings > Pages > Source to
   GitHub Actions.
4. Set the domain apex as the custom domain on **this repo only**, then add the
   DNS records. A domain on the portal repo or a `tiddnet.github.io` repo would
   move the portal.

## Known limits

- The new Firestore rules pass the portal's emulator tests but have not been
  published or used live.
- Public reads use the same free quota as the portal.
- Listing data is a snapshot until the sync is run again.
- Listing photos are hotlinked from the property managers.
