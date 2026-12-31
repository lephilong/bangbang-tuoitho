# M884 handoff

Build `bb-dark-native-commerce-m884-20261231`, baseline `6e59aad` (M883a).

- All nine previously mismatched PNGs now match the saved Dark descriptor
  byte-for-byte. `Container.blob` shortened a NUL-aligned PNG instead of shifting
  the full read window. Four new Python tests cover the real parser seam.
- `CorpsDonateFrame` and `StoreItemBuyAskFrame` now render directly from source
  trees and unchanged original PNGs. Five components, zero unresolved images.
- Mystery confirmation pins its original period/slot/item/count/price and refuses
  changed offers, exhausted stock, spent balance, changed session or busy state.
  Four new JS tests cover the real dialog callback boundary.
- Shared event modal closure disposes the new renderer; Guild uses the existing
  visual-disposal list. Server rules and transaction/recovery paths are unchanged.

See `M884_NATIVE_COMMERCE_SOURCE.md` and `M884_NINE_BITMAPS.json`. The old claim
that these nine are different revisions was incorrect; M883 reports now link to
the correction. Do not generate/repaint replacement art or extract protected
remote packages. The successful extraction used the previously saved plaintext
BBP1 index only.

QA: 376 JS tests pass; Linux staging 287/287; Windows 286 + 1 skip. Actual staging
browser created a disposable Guild through existing native actions, donated
10 points for 100 silver, bought one mystery bundle for 599 cash and verified its
five-item receipt. Both native dialogs fit three viewports with no page errors.
Those transactions are isolated staging tests, not production transactions.

Controllers: current conversation workspace `work/bangbang-lead-m884`.
Evidence: `E:\ToolLo\KiemTien\reports\bangbang-team\m884`.
`prepare_release.py` builds the reviewed frontend release and stages the updated
build tool/test sources separately. `tools/` and `tests/` must not be deployed to
production. Final release evidence records commits, actual backups and hashes.

Outstanding parity: hidden Dark event pools/odds, prices/quotas/stock, Guild gift/
buyback/upkeep, VIP backend and unrelated missing assets/map130/Santa remain
unverified. The original UI classes do not prove those server rules. Some event
auxiliary dialogs still retain their local implementation and are not declared
finished by this release.
