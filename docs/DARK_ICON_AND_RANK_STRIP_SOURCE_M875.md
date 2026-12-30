# M875 source follow-up: exact icons and rank-strip metadata

Source-asset follow-up. No credentials were used, no full bundles/music were fetched, and no icon substitute was created. Exact rank/level PNG sheets and data-only source metadata are published in this branch.

## Fresh public source leads

The user-provided offline repository `VuongGiaKayn98/BangBang_Offline` exposes one branch, `main` at commit `c1cf0f2bec9a35ee16066c47800703027d9b80e2`; GitHub reports no tags or releases. No newer branch/release manifest lead was found.

The prior public `bangbangunit.unitglobalvn.com/game_ruffle` HTML path redirects to `/login?next=/game_ruffle`, so no unauthenticated content/asset enumeration was continued. The public CF4VN landing page has no game `rez`/fileList manifest. Its four narrowly requested target/positive-control paths returned the same invalid 66-byte 1×1 PNG, so those responses do not establish original assets. See M874 source evidence for exact URLs, hashes, and controls.

No exact icon PNG files were found in this pass. Although the captured client has no garage catalog under `/content/` and `dark.json` has no `ItemTemplate` table, its separate relative `./m8_garage_catalog.json` binding is verified below. The three prior logical fileList mappings and local-byte absence remain as recorded in `DARK_ITEM_ICON_MAPPING_M874.md`.

### Exact garage catalog path and icon binding

The captured application client’s `M8UIAssets.load()` fetches `N('./m8_garage_catalog.json')`; on its `/html5/` base this resolves to `/html5/m8_garage_catalog.json`. The captured BBP1 index maps that exact path (FNV-1a `0xfa12510e`) to package `f4c9a5acd172f440aad47df05765db64`. The single package response was 8,476,637 bytes, SHA-256 `f4c9a5acd172f440aad47df05765db64a825cb3f0149065766897b8840f37049`, and was byte-identical to the local catalog. Its records bind IDs 2900009, 2900012, and 2900013 to `zh_CN/icon/item/midFestival.png`, `zh_CN/icon/item/christmas.png`, and `zh_CN/icon/item/springFestival_2016.png`, respectively.

The user-provided original `official_rez/zh_CN/xml/ItemTemplate_table.xml` (SHA-256 `e994871b6ef5735da79c4f7cf4c0a8815e2a75b33ba6be8eef7362953d846c0c`) independently binds those IDs through `szIconPath1` to `midFestival.png`, `christmas.png`, and `springFestival_2016.png`. This proves exact item-to-logical-icon identity. It does not recover any of the three PNG byte files, so the icon gap remains.

### VIP large badge bounded lookup

`ui-json.bin` records `zh_cn/gui_summer/controls/vip/super/sv6.png` as a 28×16 logical image. Its exact normalized BBP1 path `/dark-assets/zh_cn/gui_summer/controls/vip/super/sv6.png` maps to package `6893bac910d7d3731d8db4a4f95df0cd`; the exact PNG response is 867 bytes with SHA-256 `6893bac910d7d3731d8db4a4f95df0cd6c6b5290422eca29084240f00c93aa5e`. This is the valid small-badge positive control. The requested large logical path `/dark-assets/zh_cn/gui_summer/controls/vip/super/svip6.png` has no entry in the captured BBP1 index. `m84_panels_catalog.json` also marks `.../super/SVIP6.png` as `original mapped file missing`. This is a captured-index gap only, not a global-absence claim; the small badge was not substituted.

On `https://bangbang43.space`, the exact rank-5 package and one known level-strip package control both returned 404 text/plain (9-byte `Not Found`), as did their exact manifest PNG paths. Because the positive control failed, no conclusions were drawn from that host and no further requests were made there.

## Captured rank-strip contract

`E:\ToolLo\KiemTien\bbdark-shots\client.js` SHA-256 `920ad94eab170b8cb0070c765c1d13b2855867b9071ab53563d48485df365957` contains `$p` at character offsets 1024878–1025406:

```js
function $p(e,t,i=0){let a=e.rankStrips?.[t];if(!a)return null;let s=x("span",null,"dark-bxh-medal"),n=new Image,r=(Number(t)===7?34:28)+i,o=Math.round(r*a.height/a.width);return Object.assign(s.style,{width:r+"px",height:o+"px",alignSelf:"center"}),n.style.width=r+"px",n.style.maxWidth="none",n.alt="",n.src=N(a.url),n.style.height=100*a.frames+"%",s.append(n),a.frames>1&&n.animate([{transform:"translateY(0)"},{transform:"translateY(-100%)"}],{duration:1e3*a.frames/a.fps,easing:"steps("+a.frames+",end)",iterations:1/0}),s}
```

This establishes that the runtime registry is indexed by section/type and supplies `url`, `width`, `height`, `frames`, and `fps`; multi-frame art is a vertical strip animated in steps. It is not a static `section_icon_*` bitmap contract.

At character offset 1552828, the same captured client loads `/content/rank-fx/manifest.json` as `this.rankStrips`. A direct origin GET to `https://bangbangdark.com/content/rank-fx/manifest.json` returned 404, but that is not the client path: its `N()` resolver uses the BBP1 index to return `/p/<package>.bin` or a blob.

Captured public JSON evidence is limited to:

- `ui-json.bin`, SHA-256 `8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc`, with 9,422 logical image names and 8,049 size records. It contains static rank labels/row assets but no `rankStrips` manifest object or sprite-sheet records bound to the dynamic contract above.
- `dark-json.bin`, SHA-256 `c66e2e2d10840187e77a39a13daa54880bfa40fadb853a6bbbe080bc03d378fa`, with three presentation bindings and eight tables; none names a rank-strip registry.

The local captured BBP1 index maps `/content/rank-fx/manifest.json` (FNV-1a `0x9510a22f`) to package `c43e2a0488f3cb5f57663bf4ff54a703`. That exact 3,963-byte JSON package was fetched and has SHA-256 `c43e2a0488f3cb5f57663bf4ff54a703c803b819808289f56ae99a156119feb8`. It contains eight entries with original logical SWF/source hashes and exact content-addressed PNG URL/hash, dimensions, fps, and frame count. Seven exact PNG package objects pass signature/SHA/dimension verification; the `section_icon_diamon.swf` PNG maps to package `8b252894aaff2fce3f4e03b7dfa34a4b`, which returned 404 and remains unresolved. For the seven available sheets, PNG width equals manifest width and PNG height equals manifest height times frames. No static-rank substitution was used.

## Captured level-strip binding

The same captured client loads `/content/level-fx/manifest.json` in its presentation loader. For each manifest entry `(o, l)`, it overlays `levelStrip: l` on `chrome.charLevelEffect${o}`. A direct origin GET to the logical path returned 404, but the local captured BBP1 index maps its FNV-1a `0x6fe7e887` to package `bfb10baf71d7644df7b993ed0d4eb73f`. The exact 2,997-byte JSON package was fetched and has SHA-256 `bfb10baf71d7644df7b993ed0d4eb73ff64d45a737bdd1e8d8f0e6fe9d126117`.

The manifest covers all six original effect SWFs and specifies exact source SHA, content-addressed PNG URL/hash, frame width/height, offsets, blend mode, fps 24, and 14 frames. Each exact PNG package object was fetched and verified against the manifest SHA and PNG IHDR; each is a horizontal strip (`PNG width=manifest width × frames`, `PNG height=manifest height`). The captured `ui-json.bin` and `dark-json.bin` do not contain the manifest, but the BBP1 package binding does. No login or broad bundle fetch was used.

The user-provided AS3 source independently confirms the original six level-effect resource bindings:

- `_decomp_selectserver/scripts/model/ResourcePath.as` returns `GlobalDef.resRoot + "/gui_summer/level/level_effectN.swf"` for N=1..6.
- `_decomp_selectserver/scripts/control/char/CharTool.as`, `getLevelEffectPath`, selects effect 1 for levels 11–15, 2 for 16–20, 3 for 21–25, 4 for 26–30, 5 for 31–35, and 6 for 36+.
- Matching local original SWFs are present under `E:/WEMAKE/BangBang/official_rez/zh_CN/gui_summer/level/level_effectN.swf`.

These bindings prove the source effect files and level bands. The exact manifest and strip bytes are now available through the captured BBP1 mapping; no SWF conversion is needed to reproduce the original active Dark animation.

### Resolver and native playback boundary

The captured client's `N()` is a same-origin path resolver: it normalizes a path, hashes it, and consults the `/assets.bin` index, returning either a local Blob URL or `/p/<entry>.bin`. `urls.json` is a capture with `loggedIn:false`; it records 270 URLs and no literal `/content/` requests. The captured plain `assets-index.bin` was sufficient to resolve the exact manifest and image package keys without reading the broad `/assets.bin` payload.

Exact direct public GETs for the manifest logical paths and sibling metadata paths `/content/quick-chat.json`, `/content/dark-menus.json`, and `/content/room-honors.json` returned the same 404 text/plain 14-byte response. Since the client resolves these paths through the index, direct-origin 404s alone are not proof of absence. The exact two manifest packages were resolved through the local captured BBP1 index and fetched as individual JSON packages.

The existing local M83 presentation catalog independently supports exact original Flash playback of all six original effect assets. Each cataloged `nativeMovie` records identical `sourceTagStreamSha256` and `renderTagStreamSha256`, no script tags, an 80×40 original stage, 24 fps, 14 root frames, and clip masks. This can support playback of the original Flash timeline, but the recovered Dark level-strip PNGs and manifest are now the exact browser source. NativeMovie playback is not claimed pixel-identical to those sheets.

| Effect | Original source SHA-256 | `nativeMovie` SHA-256 |
| --- | --- | --- |
| 1 | `4f05d2900bfafab30bc88f5d76fa2aa87b5934dc4e1673f1465d0f6e5761c488` | `59e0d29457abd440311bb99e08a74d6b57d2662dd41f28f76d058e0d38af1732` |
| 2 | `f4051d504512af2998569f57a91b025b2b31b240a11248fd98f2c4cc08f6f953` | `511a1a0c88d125f151fb29a1f7f153619bc55581523d5c469bb950013ec96567` |
| 3 | `448ba4bcd6ce022730e62f0427770f9d2485427eea05b51c58088db403621e35` | `e170df7baefd97b518e5c595ea97845e8e99b8b60529d11ec6f7d079cb371f77` |
| 4 | `2defe9d7817610454adbe8f19a08d4709edf661c3c53cdf04656794197c4b2f4` | `b8acaaa77a4496b12cb6581ff3ee47658f9e0b6f3060a8c45d2a689fc80aa77c` |
| 5 | `4399deb966b64109adce9d62eb1f7d4d67c77d98bca85a30b277f3544e79cba0` | `496b1956880f74aa93308473f7ef5e0249a892ec2739899b01f63a21f9cee70b` |
| 6 | `fed80a41e7df90d1dc71913389be7ae6586b082fa00ebd65d7610241e99eff32` | `0edd286e12b7503487f0e2f4a8b19c4e18fc34c9090d2c6c28191351876c1c84` |

## Fresh GitHub metadata check

The exact user-provided `VuongGiaKayn98/BangBang_Offline` repository metadata was rechecked: one branch (`main`, `c1cf0f2bec9a35ee16066c47800703027d9b80e2`), no releases, and no tags. No new alternate file-list version was exposed, so there is no new exact three-icon mapping or asset evidence from this lead.
