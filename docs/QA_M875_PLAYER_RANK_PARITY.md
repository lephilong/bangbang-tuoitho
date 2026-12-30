# M875 player rank parity QA

## Scope

This focused audit covers source-backed VIP binding and original level lightning in the player leaderboard and selected character preview. It used five page-local rows at levels 10, 11, 35, 36, and 40 with active normal VIP, expired VIP, and active super VIP data. The fixture changed only the in-memory leaderboard cache. It did not grant account entitlements or submit game writes.

The source oracle is Dark client SHA256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`, `pm`/`Vw`/`Tr`/`em` level and VIP rendering, and verified M875 strip metadata in `www/html5/m875_rank_effects_catalog.js`. The six original level PNG sheets retain their manifest SHA256 and dimensions; `node --test tests/m875_rank_effect_assets.mjs` passed 3/3.

## Result

The isolated local UI run passed at 1280×800, 1024×768, and 800×600. Each viewport checked source asset URL and sheet dimensions, level-band mapping, 14-frame stepped playback at 24 fps, live `currentTime` progression, row `.5` source scale composed with stage scale, and preview native 80×40 scale. It also checked row small VIP1/SV6/max-VIP asset binding and name styling; normal VIP1 appears in the selected preview, expired VIP does not. `prefers-reduced-motion` and a synthetic `document.hidden` plus `visibilitychange` event paused and resumed the strips. A removed strip's animation reached `idle` with null current time after rerender.

The preview's large super VIP6 badge remains unavailable because `m84_panels_catalog.json` marks `zh_CN/gui_summer/controls/vip/super/SVIP6.png` as “original mapped file missing.” The renderer correctly emits no broken image. This audit does not claim large super VIP preview parity until the exact original asset is recovered.

## Ranked medal strips

The ranked fixture separately rendered types 0 through 7 at all three viewports. Types 0, 1, 2, 3, 4, 6, and 7 resolved the seven verified source strips. The test checked source URL, full PNG sheet dimensions, source frame count and fps via the exact catalog timing, host widths (28px except 34px for type 7), source aspect ratio host height, full-sheet image height, WAAPI stepped timing and advancing current time, then confirmed rerender cleanup. Type 5 has no source strip; its existing static medal art and accessible rank text rendered as fallback.

Type 0 uses its exact source dimensions and the UI's source-backed aspect-ratio formula, which yields a 28×1 native host from the 566×27 frame. The fixture records that geometry as rendered; it does not replace the source ratio with an invented size.

Before fixture injection, the actual read-only M874 API leaderboard response exposed `char_vip_time`, `char_vippoint`, and `char_super_vip_time` on each of the first three returned rows; all were present with value 0. The runner records the same three fields for the public M875 run after deployment.

The runner registered a disposable QA account, used actual read-only profile and leaderboard requests, and blocked purchase/apply/claim/inventory/guild/garage/event action routes. The browser reported no page errors or attempted blocked writes. Local mode served the current worktree UI and the exact original M875 strip PNGs. It was not a public deployed-build check; no `M875_EXPECT_BUILD` was asserted.

## Public M875 deployment check

The post-deployment public-only pass verified build `bb-dark-rank-fx-m875-20261230` with `M875_LOCAL_UI` unset. UI code, catalogs, and all image requests came from the live site; only in-memory fixture rows were substituted after actual leaderboard and own-rank reads settled. The same three viewports passed the player VIP/level checks and all eight ranked types, including type 5's static fallback. All three actual pre-fixture API rows exposed the three VIP fields with value 0. There were no page errors or blocked writes.

## Evidence

Local JSON and screenshots are in `E:/ToolLo/KiemTien/reports/bangbang-team/m875/player-rank-ranked-local6/`. Public M875 JSON and screenshots are in `E:/ToolLo/KiemTien/reports/bangbang-team/m875/player-rank-public/`. The public M874 baseline is in `E:/ToolLo/KiemTien/reports/bangbang-team/m875/player-rank-baseline/` and records the pre-M875 missing VIP behavior; it is a red baseline, not a final public verification.

Run the local check after building the stylesheet bundle from current source:

```powershell
python tools/build_m852_boot_styles.py
$env:M875_LOCAL_UI = '1'
$env:M875_AUDIT_OUTPUT = 'E:\ToolLo\KiemTien\reports\bangbang-team\m875\player-rank-local'
python tests/browser_m875_player_rank_parity.py
```

The generated `www/html5/m852_boot_styles.css` bundle is intentionally excluded from this QA commit; root owns the final build and release.
