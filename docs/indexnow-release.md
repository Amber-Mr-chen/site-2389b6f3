# IndexNow release notification

Run only after an owner-approved production release, never as part of a build or preview:

```sh
NEXT_PUBLIC_SITE_URL=https://onlinememorial.shop node scripts/notify-indexnow.mjs --released-production
```

The command verifies the deployed `/indexnow-key.txt` matches the repository key, then submits the homepage with an explicit `keyLocation`. IndexNow otherwise assumes a `<key>.txt` file, which this site does not serve. Protocol reference: https://www.indexnow.org/documentation

HTTP 200 means accepted; 202 means accepted pending key verification. Neither proves indexing. Errors stop the command; 429 does not trigger retries. Do not resubmit repeatedly. This is an explicit post-release action, not a scheduled job. Run it for the next approved production release; no release is authorized by this repair.

## Observed evidence (2026-12-13)

The public key file returned HTTP 200 with the expected key. A direct submission with `keyLocation=https://onlinememorial.shop/indexnow-key.txt` returned HTTP 202. A separate earlier submission attempt was rate limited (429). No further live submissions are needed in this repair. Automated regression tests use simulated responses and run in prebuild; they never notify a search engine.

## Image approval hold

Requests `orq_r1odmkg515` and `orq_r1ocsyjdt6` remain deferred pending the owner's designated final 17-image branch, mapping/checksum manifest, and sample approval. No new art preview, imagery replacement or production deployment is authorized. The discovered branches `media/original-still-life-v1` and `media/photographic-memorial-v1` were inspected, not merged; the latter's manifest describes procedural Blender renders, which does not establish that it is the requested final larger-flame AI photographic set. Do not generate or source alternatives. Preserve all existing unrelated functionality and family data.
