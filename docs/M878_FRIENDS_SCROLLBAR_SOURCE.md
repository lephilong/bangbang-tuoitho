# M878 Friends scrollbar original asset provenance

This is a four-PNG scrollbar set, separate from the five still-missing shop/rank/VIP images.

The active Friends stylesheet's track background package `/p/a5c848d3bd28ae3f44e9e929aadd098d.bin` is the exact `flow.scrollbar_bk` PNG already cataloged in both M84 and M85. Its full SHA-256 begins with that 32-hex package ID. `M8UIAssets` registers `flowPresentation.assets` into the existing resource map, so the Friends component can use these existing logical keys and local `/rez` URLs instead of retaining a `/p/` URL.

| Existing flow key | Original logical path | Local `/rez` URL | Full SHA-256 | Bytes | Decoded size |
| --- | --- | --- | --- | ---: | ---: |
| `flow.scrollbar_up` | `zh_CN/gui_summer/controls/gameroom/scrollbar_up.png` | `/rez/zh_CN/gui_summer/controls/gameroom/d2da85f5881dd1f98c7040677070aa39.png` | `f4e7f050514c281938a8e4f2ff5527d5859877e0a37f97222905846891b4648d` | 263 | 19×19 |
| `flow.scrollbar_down` | `zh_CN/gui_summer/controls/gameroom/scrollbar_down.png` | `/rez/zh_CN/gui_summer/controls/gameroom/c13374a7a7bcbe5de0def3c9eb39665a.png` | `cb081a9cacdc1428f3ed0d4d93269214ac77b30e4079959fd6134af845ecef44` | 265 | 19×19 |
| `flow.scrollbar_block` | `zh_CN/gui_summer/controls/gameroom/scrollbar_block.png` | `/rez/zh_CN/gui_summer/controls/gameroom/258da21261e4888e887484eb4983722c.png` | `b545fb32de9383d51818e25b8b99123440be0cb8d1462093be6864ac40d4a5ef` | 405 | 19×505 |
| `flow.scrollbar_bk` | `zh_CN/gui_summer/controls/gameroom/scrollbar_bk.png` | `/rez/zh_CN/gui_summer/controls/gameroom/d2a8bd6f9358218e79760099957aa6df.png` | `a5c848d3bd28ae3f44e9e929aadd098d8e25fd3804eaf29092f7d3262b889b06` | 115 | 20×100 |

Each corresponding original PNG under user-provided `E:/WEMAKE/BangBang/official_rez/zh_CN/gui_summer/controls/gameroom/` was decoded and matched the M84 catalog SHA-256 exactly. The track asset's source width is 20 pixels; the supplied CSS displays it at 18 pixels. No image bytes or catalog records were added or changed.
