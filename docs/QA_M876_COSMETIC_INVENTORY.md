# M876 cosmetic inventory QA

## Source oracle

The active client captured for Dark UI has SHA256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957`. Function `v5`, corresponding to local `renderCosmeticInventory`, begins at decoded character 916842 (byte 916902). It keeps a focusable portrait image hit target at native `(14,45,180,240)` scaled `.8`; it does not add a separate green Use button. The card exposes the full cosmetic name. A character bonus label uses native y=237, 11px text, color `#ffb795`.

## Red baseline and local result

The baseline report at `E:/ToolLo/KiemTien/reports/bangbang-team/m876/inventory-red-baseline/` used only a page-local copy of `controller.snapshot`. At 1280×800, 1024×768, and 800×600 it covered bag types 4 and 7, each with permanent unequipped and equipped items, active timed item, expired item on page 2, and an empty state. The two permanent items per bag produced 12 extra green equip buttons across the viewport/bag cases. The supported avatar bonus rendered at 12px `rgb(255,188,134)` instead of the source style. The baseline did not activate any item.

The local fixed run at `E:/ToolLo/KiemTien/reports/bangbang-team/m876/inventory-callback-local/` passed all six bag/viewport cases: no extra button, source portrait hit target and accessibility state, full title, 11px `rgb(255,183,149)` avatar bonus at y=237, timed and expired fee buttons disabled, and empty text/Shop CTA. A headless mouse click and Enter key activation were directed to a page-local mock of `controller.useCosmeticItem`; they captured bag/slot arguments without reaching the client. The guarded client `useCosmetic` call count stayed 0 and there were no blocked writes or page errors. Local mode served worktree HTML5 code; inventory entries remained in memory only.

The script defaults to expecting zero extra buttons, so the old renderer produces a red failure after writing the complete report. It can run against the live site with no UI override and an exact build assertion after M876 deployment:

```powershell
$env:M876_EXPECT_BUILD = '<deployed M876 build id>'
$env:M876_AUDIT_OUTPUT = 'E:\ToolLo\KiemTien\reports\bangbang-team\m876\inventory-public'
python tests/browser_m876_cosmetic_inventory.py
```

The public-only run passed on `bb-dark-inventory-diamond-m876-20261230`, with
`local_ui:false`, at all three viewport sizes and both bag categories. Reports
and 18 unchanged screenshots are in
`E:/ToolLo/KiemTien/reports/bangbang-team/m876/inventory-public/`.
There were zero extra buttons, page errors or attempted blocked writes. The
mouse/Enter checks reached only the page-local UI callback mock; the client
`useCosmetic` count remained0. No actual equip, grant or purchase was submitted.
