# M872 missing cosmetic icon check

Read-only lookup of the three exact logical icon paths used by `www/html5/m8_garage_catalog.json`. No assets or catalog files were changed because exact originals were unavailable.

| Item | Exact requested logical path | Result |
|---:|---|---|
| 2900009 | `zh_CN/icon/item/midFestival.png` | Missing from `E:\WEMAKE\BangBang\official_rez`, local `/www/rez`, and the current garage asset map. No exact-basename file found elsewhere in `official_rez`. |
| 2900012 | `zh_CN/icon/item/christmas.png` | Missing at the exact path and from the garage asset map. `official_rez` contains `zh_CN/gui_summer/controls/main/christmas.png`; this is a different logical art path and is not treated as the item icon. `m84_panels_catalog.json` has individual `christmas.swf` renders, not the requested PNG. |
| 2900013 | `zh_CN/icon/item/springFestival_2016.png` | Missing at the exact path and from the garage asset map. `official_rez` contains `zh_CN/individual/icon/springFestival_2016.png` (plus big/hall/loading variants); these are separate logical paths. The panels catalog records the individual icon at a distinct path/hash and it is not treated as the requested item PNG. |

`m8_garage_catalog.json` independently lists all three as `missingAssets` with reason `Mapped and literal resource files are absent`. No exact matching logical records were found in the inspected original local catalogs (`m84_panels_catalog`, `m81_panel_catalog`, `m3_asset_catalog`, `m5_asset_catalog`) or in the existing verified image hash map. No public-site fetch was attempted. Keep these three icon bindings explicitly unresolved until exact original files/provenance are available; do not substitute the related individual or UI art.
