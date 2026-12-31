# M881 VIP native parity

## Source and UI

- Compared against the saved public Bang Bang Dark client bundle
  `reference-client.js`, SHA-256
  `6a4c369708bb6d6800e467e112f6c98ab834a85ae584d3e7dfc9a0faa859681b`.
- Active `VipPrivilegeFrame` renderer slice: bundle offsets `1619128–1621900`,
  SHA-256 `7e67eab7c19d305ca66c325985516f3d03dec7698352adcb61eab3095dde6b7f`.
- `VipViewFrame` uses a 1000×620 stage. The original VIP component descriptor
  remains 682×610; `VipPrivilegeFrame` remains 860×591. The stage size is not
  the frame size.
- Existing native art and descriptors are from `m832_meta_catalog.js`; no
  replacement frame or buttons were drawn.

## Implemented binding behavior

- VIP level badge requires an unexpired VIP time and the matching points
  threshold. The main VIP view previews the next points tier, as the active
  Dark renderer does; at VIP1 with 840/1000 points the preview is VIP2.
- An open panel follows native point/expiry updates using the server clock without waiting for the next HTTP poll; unchanged packets do not rebuild its DOM.
- At maximum points, the label is `points / MAX`, there is no next-tier badge
  or next reward, and the progress bar is full.
- Keeps the original `btnBuyVip` visible but disabled with `Chưa mở nạp VIP`;
  hides the nodes hidden by the active Dark view and removes the two
  non-native appended buttons.
- Privilege arrows select the current tier then move through the original
  tier pages. Perk text follows the source fields and wording. Reward icons
  use the source item formula `2001120 + tierId` where the catalog contains
  art.
- Existing welfare access remains on the separate `M8EventsUI` native route
  (`eventsTab='vip_welfare'`); the original VIP privilege button remains the
  route into the original privilege frame.

## Verification

- `node --test tests/m881_vip_presentation.mjs`: 6 passed.
- `python -m py_compile tests/browser_m881_vip_native.py`,
  `node --check www/html5/m832_meta.js`, and `git diff --check`: passed.
- `python tests/browser_m881_vip_native.py`: passed against the public page
  with candidate module overrides only, at 1280×800, 1024×768 and 800×600.
  Four page-local fixtures covered zero points, expired VIP, VIP1→VIP2 preview,
  and max tier. Original privilege arrows rendered pages at 10, 1,000 and
  10,000,000 points. The separate VIP welfare route opened. No page errors or
  protected purchase/claim/activation writes occurred.
- Screenshots and machine-readable report:
  `E:\ToolLo\KiemTien\reports\bangbang-team\m881\vip\`.

## Not inferred

- VIP purchase, activation, renewal, or entitlement changes remain unavailable
  because no verified payment/provider contract was established. The native
  buy control is therefore disabled; the VIP backend and account data were not
  changed by this work.
- The native source preview and displayed perks are verified. Any additional
  server-side effects outside the available `vipPrivileges` catalog were not
  asserted as implemented.

## Deployed public acceptance

M881 is deployed. Final checks use the unchanged published UI module bodies.
See [release results](BB_DARK_PARITY_M881_RESULTS.md) for canonical public reports,
fixture isolation, deployment hashes, screenshots and verification limits.
