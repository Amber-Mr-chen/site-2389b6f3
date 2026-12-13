# Isolated permission observations

Scope: local handler execution only, `node scripts/test-expiry-isolated.mjs`.
Synthetic in-memory account/order, storage and clock; no external requests,
persistent records, real orders, deployments or provider calls.

The route-level harness observed:

| Clock relative to valid_until | Active pass | View page API | Existing photo count | Read stored media | PDF export | Add photo | Delete photo |
|---|---|---:|---:|---:|---:|---:|---:|
| -1 millisecond | Tribute | 200 | 11 | 200 | 201 | 400 | 404 |
| exact boundary | none | 200 | 11 | 200 | 402 | 402 | 404 |
| +1 millisecond | none | 200 | 11 | 200 | 402 | 402 | 404 |

The before-expiry add request intentionally supplies no file: 400 proves it passed
the entitlement check, not that a valid upload succeeds. Export uses a synthetic
renderer response: 201 demonstrates authorization, not production PDF quality.
404 on DELETE means the tested photo route does not implement deletion; it is not
a successful deletion or proof that deleting the whole memorial is unavailable.
Existing photos beyond the ten-photo free limit remained readable in this test.
There is no observed automatic purge here, but this is not evidence of permanent
storage, backups, recovery guarantees, or future retention policy.

Two creations under the same active synthetic order both succeeded. Creation does
not bind the order to one memorial. This is an observed gap, not a passed
one-order/one-page acceptance test. This repair has not silently restricted existing
account-level entitlements or changed purchase terms to conceal that gap.

Photo-processing evidence (`node scripts/test-photo-processing.mjs`): synthetic
120×80 JPEG with EXIF orientation 6 decoded to 80×120 display and thumbnail.
Original 1,074 bytes; display 822 bytes; thumbnail 822 bytes. Display EXIF absent.
Forced decoding failure left the source File intact. These are flat synthetic
pixels, not evidence of face-detail fidelity. GPS-specific metadata, upload HTTP
failure preservation, and end-to-end management uploads remain untested.

The fixture doubles deliberately do not model D1 transactions, R2 lifecycle rules,
provider webhooks or deployment behavior. No claim about the reported deployed
Cloudflare failure or actual customer retention follows from these local results.
