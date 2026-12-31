# Gara skin ownership count correction (M881)

The observed Dark Skin panel labels this statistic as the number of distinct
skins owned, separate from its per-quality ownership rows. Its screenshot is
kept outside the repository because the browser session is private:

- Evidence: `C:\Users\Long Tong\Documents\Codex\2026-12-14\https-bangbang-goltong-io-vn-html5\work\dark-browser-audit\21-skin.png`
- SHA-256: `c62aa0f4334949fe1d3f44610ee628a2d83f9f215ebca20ea531813eead4690f`
- The related saved browser client is 2,283,254 bytes, SHA-256
  `6a4c369708bb6d6800e467e112f6c98ab834a85ae584d3e7dfc9a0faa859681b`. The
  count correction is grounded in the visible panel label/summary, not an
  asserted source method offset; no account snapshot or inventory values are
  included here.

`m8_garage.js` now counts unique positive skin `itemId` values whose gallery
row is owned. Repeated inventory stacks with one template ID count once;
different owned templates at the same quality count separately. The base
appearance (`itemId: 0`) and level-look choices are excluded. The displayed
summary keeps the source panel wording, “Sở hữu N skin khác nhau”, and exposes
`data-testid="garage-skin-owned-count"` / `data-skin-count` for rendered QA.
Per-quality ownership status, equip acknowledgements, unavailable assets, and
server rules were not changed.

Focused checks: `node --test tests/garage_skin_count.mjs` (2 passing). The
browser team owns the source-frame comparison at 1280×800, 1024×768, and
800×600. This check does not claim every skin preview or animation is source
identical.


Rendered acceptance passed at all three sizes using the real network document
and only the candidate garage module overridden. Both live QA ownership and
page-local duplicate-stack/same-quality cases passed; active skin status and
unowned equip gating remained correct, with0 page errors/blocked game writes.
Canonical candidate report: `E:/ToolLo/KiemTien/reports/bangbang-team/m881/garage-final/garage-skin-public.json`.

## Deployed public acceptance

M881 is deployed. Final checks use the unchanged published UI module bodies.
See [release results](BB_DARK_PARITY_M881_RESULTS.md) for canonical public reports,
fixture isolation, deployment hashes, screenshots and verification limits.
