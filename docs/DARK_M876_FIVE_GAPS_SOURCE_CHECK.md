# M876 bounded source check: five missing original assets

No credentials, authentication retries, broad media bundles, audio, decryption, or substitute art were used. This check only used exact public metadata and user-provided local original files.

## Current public Dark entry and index

- `GET https://bangbangdark.com/` returned a 3,495-byte HTML portal with a `/play` link and `/site/site.js?v=585` script.
- That exact small script response was 15,126 bytes and contained no `/html5/`, `/assets.bin`, `/p/`, `manifest`, or `game_ruffle` references.
- `GET /play` returned 302 to `/`; `GET /html5/` returned 404; `GET /assets.bin` returned 404.
- A bounded `Range: bytes=0-7` request to `/assets.bin` returned 404 without a body. No table request was made.

The current public entry therefore did not expose a fresh index or current asset metadata. This is an access-surface result, not evidence that the five assets are absent from every original source.

## Three shop icons

The source-backed ID bindings remain verified in M875: the client’s relative `./m8_garage_catalog.json` URL maps through captured BBP1 to a single JSON package byte-identical to the local catalog; original `ItemTemplate_table.xml` confirms `szIconPath1` for IDs 2900009, 2900012, and 2900013. Their exact logical icons are `midFestival.png`, `christmas.png`, and `springFestival_2016.png` under `zh_CN/icon/item/`.

No exact PNG bytes for these three paths were recovered in this check. No same-name asset or other namespace art was substituted. See [M875 source evidence](DARK_ICON_AND_RANK_STRIP_SOURCE_M875.md) for the package, XML, and hash details.

## Animated Diamond rank 5

The exact original local Flash source `zh_CN/gui_summer/controls/ladder/section_icon_diamon.swf` exists in `official_rez`, `netzone_harvest/named`, and `bangbanglight_cache/named_full`. All three copies are 237,603 bytes with SHA-256 `2c9b4a49584e79937a515607500c046a63a6ecb1b48479211d26017d2a7ea2ae`, matching the `sourceSha256` in the captured rank manifest.

The exact Dark PNG strip is still unresolved: its captured manifest expects SHA-256 `8b252894aaff2fce3f4e03b7dfa34a4ba5d795b442402d388be2c98f29eec174`; the old captured BBP1 mapped it to package `8b252894aaff2fce3f4e03b7dfa34a4b`, but that package returned 404. The fresh public index check above could not expose a current mapping.

The local app has generic native movie playback in `m82_menu_animation.js` and `m8_assets.js`, but no `section_icon_diamon.swf` catalog binding appears in the M81/M82/M83 catalogs. This establishes an original Flash source alternative only. It does not supply the missing Dark PNG, manifest geometry, or pixel parity. No SWF conversion was performed.

The M84 flow catalog contains `flow.sectionIcon5`, bound to the same original source SHA and a `nativeMovie` record. Read-only parsing of the original SWF found CWS version 15, a 200×200 stage, 24 fps, 40 root frames, eight nested sprites, and no script or sound tags. Its uncompressed native tag-stream SHA-256 is `b06947d0e505d44edda34974142a0b94819557318b7182456a90799247d94f21`, matching both `sourceTagStreamSha256` and `renderTagStreamSha256` in the catalog. That record names a 256,668-byte native movie with SHA-256 `c5a9d84a8fa29b958a466c753caa2af33904e2ffbf62c6cefe0a6dbb92082bb6`, 40 frames at 24 fps, and viewport `[-98,-37,297,211]` over the original 200×200 stage; the derivation says only the viewing RECT and file length changed.

The exact native movie was fetched from `https://bangbang.goltong.io.vn/html5/assets_m84/panels/movies/c5a9d84a8fa29b958a466c753caa2af33904e2ffbf62c6cefe0a6dbb92082bb6.swf` using a standard browser User-Agent. It returned HTTP 200 `application/vnd.adobe.flash.movie`, 256,668 bytes, and the exact catalog SHA-256. The unchanged bytes are now in the M876 source worktree at `www/html5/assets_m84/panels/movies/c5a9d84a8fa29b958a466c753caa2af33904e2ffbf62c6cefe0a6dbb92082bb6.swf`. Parsing that exact file confirms the cataloged tag-stream SHA, 395×248 render RECT, 24 fps, 40 frames, eight nested sprites, and zero script or sound tags. The existing M82 player verifies local movie size and SHA before Ruffle playback and sets volume to zero. This is a verified source-identical Flash timeline alternative, not evidence of Dark PNG-strip parity.

## Large SVIP6 badge

The prior captured BBP1 check found no mapping for exact normalized `/dark-assets/zh_cn/gui_summer/controls/vip/super/svip6.png`. Its neighboring valid small `sv6.png` positive control resolved; the M84 catalog marks the exact large `SVIP6.png` source mapping missing. Since the fresh live index is unavailable and the existing positive control is a different small badge, no substitute was used and no global absence claim is made.

## Outcome

This pass recovered no new PNG bytes for the five gaps. Exact shop ID-to-logical-icon mappings and the matching local rank-5 Flash source remain useful evidence, but only original PNG assets and manifests may close the requested visual gaps.
